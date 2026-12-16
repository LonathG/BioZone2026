const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { isValidObjectId } = require("mongoose");
const config = require("../config");
const schema = require("../cms/schema");
const { validate, mediaIds, HttpError } = require("../cms/validate");
const { buildPreview, invalidate, mediaUrl } = require("../cms/bundle");
const { record } = require("../lib/audit");
const media = require("../lib/media");
const backup = require("../lib/backup");
const mailer = require("../lib/mailer");
const { ROUNDS } = require("./auth");
const { wrap, can, requireAuth, requirePasswordChanged, requirePermission, requireSuperAdmin } = require("../middleware/auth");
const { User, Session, Page, Section, Location, ClassEntry, Post, Media, NavItem, Setting, AuditLog } = require("../models");

const router = express.Router();
router.use(requireAuth, requirePasswordChanged);

// A malformed id can never match, so it is reported as missing.
router.param("id", (req, res, next, id) => next(isValidObjectId(id) ? undefined : new HttpError(404, "Not found.")));

async function find(Model, id, name) {
  const doc = await Model.findById(id);
  if (!doc) throw new HttpError(404, `This ${name} no longer exists.`);
  return doc;
}

async function clean(fields, body) {
  const value = validate(fields, body);
  await media.requireMedia(mediaIds(fields, value));
  return value;
}

// Saves a new order. The list must contain every item exactly once.
async function reorder(Model, filter, ids, check) {
  const docs = await Model.find(filter).sort("order");
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  if (!Array.isArray(ids) || ids.length !== docs.length || new Set(ids).size !== ids.length || !ids.every((i) => byId.has(i))) {
    throw new HttpError(409, "This list has changed. Reload the page and try again.");
  }
  check?.(ids.map((i) => byId.get(i)));
  await Model.bulkWrite(ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { order } } })));
  invalidate();
}

const nextOrder = async (Model, filter) => ((await Model.findOne(filter).sort("-order"))?.order ?? -1) + 1;

const hasDraft = (s) => JSON.stringify(s.draft) !== JSON.stringify(s.published);

// ---------- Schema and overview ----------

router.get("/schema", (req, res) => res.json({ ...schema }));

router.get("/overview", wrap(async (req, res) => {
  const isSuper = req.user.role === "super_admin";
  const [pages, sections, locations, classes, posts, published, files, activity] = await Promise.all([
    Page.countDocuments(),
    Section.find().sort("-updatedAt").lean(),
    Location.countDocuments(),
    ClassEntry.countDocuments({ visible: true }),
    Post.find().sort("-updatedAt").limit(8).lean(),
    Post.countDocuments({ status: "published" }),
    Media.countDocuments(),
    AuditLog.find(isSuper ? {} : { actor: req.user._id }).sort("-at").limit(10).lean(),
  ]);
  const recent = [
    ...sections.filter((s) => s.updatedByName).map((s) => ({ type: "section", id: s._id, page: s.page, name: s.name, at: s.updatedAt, by: s.updatedByName })),
    ...posts.filter((p) => p.updatedByName).map((p) => ({ type: "post", id: p._id, name: p.title.en, at: p.updatedAt, by: p.updatedByName })),
  ].sort((a, b) => b.at - a.at).slice(0, 8);
  res.json({
    counts: { pages, locations, classes, published, files },
    drafts: sections.filter(hasDraft).map((s) => ({ id: s._id, page: s.page, name: s.name })),
    recent,
    activity,
  });
}));

router.get("/preview", wrap(async (req, res) => {
  const post = String(req.query.post || "");
  res.json(await buildPreview(isValidObjectId(post) ? post : null));
}));

// ---------- Pages and sections ----------

const sectionView = (s) => ({
  id: String(s._id), page: s.page, key: s.key, type: s.type, name: s.name, order: s.order, visible: s.visible,
  isPublished: Boolean(s.published), hasDraft: hasDraft(s), publishedAt: s.publishedAt, updatedAt: s.updatedAt,
  updatedByName: s.updatedByName, rev: s.rev,
});

router.get("/pages", wrap(async (req, res) => {
  const [pages, sections] = await Promise.all([Page.find().sort("order").lean(), Section.find().sort("order").lean()]);
  res.json(pages.map((p) => ({
    id: String(p._id), slug: p.slug, path: p.path, name: p.name, seo: p.seo, updatedAt: p.updatedAt,
    sections: sections.filter((s) => s.page === p.slug).map(sectionView),
  })));
}));

async function findPage(slug) {
  const page = await Page.findOne({ slug });
  if (!page) throw new HttpError(404, "This page does not exist.");
  return page;
}

router.put("/pages/:slug", requirePermission("content"), wrap(async (req, res) => {
  const page = await findPage(req.params.slug);
  const before = page.toObject();
  page.name = validate([{ key: "name", label: "Page name", type: "string", required: true, max: 60 }], req.body).name;
  await page.save();
  await record(req, { action: "update", entity: "page", entityId: page._id, label: page.name, before, after: page.toObject() });
  res.json({ ok: true });
}));

router.put("/pages/:slug/seo", requirePermission("seo"), wrap(async (req, res) => {
  const page = await findPage(req.params.slug);
  const before = page.seo;
  page.seo = await clean(schema.seoFields, req.body);
  page.markModified("seo");
  await page.save();
  invalidate();
  await record(req, { action: "update", entity: "seo", entityId: page._id, label: page.name, before, after: page.seo });
  res.json({ seo: page.seo });
}));

router.put("/pages/:slug/order", requirePermission("content", "publish"), wrap(async (req, res) => {
  const page = await findPage(req.params.slug);
  await reorder(Section, { page: page.slug }, req.body?.ids, (sorted) => {
    const hero = sorted.findIndex((s) => s.type === "hero");
    const footer = sorted.findIndex((s) => s.type === "footer");
    if (hero > 0 || (footer >= 0 && footer !== sorted.length - 1)) throw new HttpError(400, "The hero stays first and the footer stays last.");
  });
  await record(req, { action: "reorder", entity: "section", entityId: page._id, label: `${page.name} sections` });
  res.json({ ok: true });
}));

router.post("/pages/:slug/sections", requirePermission("content"), wrap(async (req, res) => {
  const page = await findPage(req.params.slug);
  const { name } = validate([{ key: "name", label: "Section name", type: "string", required: true, max: 60 }], req.body);
  const type = req.body?.type;
  if (typeof type !== "string" || !Object.hasOwn(schema.sectionTypes, type) || !schema.sectionTypes[type].addable || page.slug === "splash") {
    throw new HttpError(400, "This kind of section cannot be added here.");
  }
  const footer = await Section.findOne({ page: page.slug, type: "footer" });
  const order = footer ? footer.order : await nextOrder(Section, { page: page.slug });
  if (footer) await Section.updateOne({ _id: footer._id }, { order: order + 1 });
  const draft = {};
  for (const f of schema.sectionTypes[type].fields) draft[f.key] = f.type === "text" || f.type === "textarea" ? { en: "", si: "" } : f.default ?? "";
  draft.title.en = name;
  const section = await Section.create({
    page: page.slug, key: `section-${crypto.randomBytes(4).toString("hex")}`, type, name, order, draft, updatedByName: req.user.name,
  });
  await record(req, { action: "create", entity: "section", entityId: section._id, label: name });
  res.status(201).json(sectionView(section));
}));

const detail = (s) => ({
  ...sectionView(s), draft: s.draft, published: s.published,
  history: s.history.map((h, index) => ({ index, at: h.at, by: h.by })),
});

router.get("/sections/:id", wrap(async (req, res) => res.json(detail(await find(Section, req.params.id, "section")))));

router.put("/sections/:id", requirePermission("content"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  if (req.body?.rev !== section.rev) {
    throw new HttpError(409, `${section.updatedByName || "Someone"} changed this section after you opened it. Reload to see the latest version.`);
  }
  const before = section.draft;
  const draft = await clean(schema.sectionTypes[section.type].fields, req.body.content);
  // Only applied if nobody saved in the meantime.
  const saved = await Section.findOneAndUpdate(
    { _id: section._id, rev: section.rev },
    { $set: { draft, updatedByName: req.user.name }, $inc: { rev: 1 } },
    { returnDocument: "after" }
  );
  if (!saved) throw new HttpError(409, "Someone else saved this section just now. Reload to see the latest version.");
  await record(req, { action: "update", entity: "section", entityId: section._id, label: section.name, before, after: draft });
  res.json(detail(saved));
}));

router.post("/sections/:id/publish", requirePermission("content", "publish"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  if (req.body?.rev !== section.rev) throw new HttpError(409, "This section changed after you opened it. Reload and check it before publishing.");
  // Checked again, because an image may have been deleted since the draft was saved.
  const content = await clean(schema.sectionTypes[section.type].fields, section.draft);
  const before = section.published;
  if (before) section.history = [{ content: before, at: section.publishedAt || section.updatedAt, by: section.updatedByName }, ...section.history].slice(0, 10);
  section.draft = content;
  section.published = content;
  section.publishedAt = new Date();
  section.updatedByName = req.user.name;
  section.rev += 1;
  section.markModified("draft");
  section.markModified("published");
  await section.save();
  invalidate();
  await record(req, { action: "publish", entity: "section", entityId: section._id, label: section.name, before: before || {}, after: content });
  res.json(detail(section));
}));

router.post("/sections/:id/discard", requirePermission("content"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  if (!section.published) throw new HttpError(400, "This section has never been published, so there is nothing to go back to.");
  section.draft = section.published;
  section.rev += 1;
  section.markModified("draft");
  await section.save();
  await record(req, { action: "discard_draft", entity: "section", entityId: section._id, label: section.name });
  res.json(detail(section));
}));

router.post("/sections/:id/restore", requirePermission("content"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  const version = section.history[Number(req.body?.index)];
  // Positions shift with each publish, so the date must match as well.
  if (!version || version.at.toISOString() !== req.body.at) throw new HttpError(404, "This earlier version is no longer available.");
  section.draft = version.content;
  section.rev += 1;
  section.updatedByName = req.user.name;
  section.markModified("draft");
  await section.save();
  await record(req, { action: "restore", entity: "section", entityId: section._id, label: section.name });
  res.json(detail(section));
}));

router.post("/sections/:id/visibility", requirePermission("content", "publish"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  const visible = req.body?.visible === true;
  if (!visible && (schema.sectionTypes[section.type].locked || section.page === "splash")) throw new HttpError(400, "This section is needed by the page and cannot be hidden.");
  section.visible = visible;
  section.updatedByName = req.user.name;
  await section.save();
  invalidate();
  await record(req, { action: visible ? "show" : "hide", entity: "section", entityId: section._id, label: section.name });
  res.json(sectionView(section));
}));

router.delete("/sections/:id", requirePermission("content", "publish"), wrap(async (req, res) => {
  const section = await find(Section, req.params.id, "section");
  if (!schema.sectionTypes[section.type].addable) throw new HttpError(400, "Built-in sections can be hidden but not deleted.");
  await section.deleteOne();
  invalidate();
  await record(req, { action: "delete", entity: "section", entityId: section._id, label: section.name, before: section.draft, after: { deleted: "yes" } });
  res.json({ ok: true });
}));

// ---------- Timetable ----------

router.get("/timetable", wrap(async (req, res) => {
  const [locations, classes] = await Promise.all([Location.find().sort("order").lean(), ClassEntry.find().sort("order").lean()]);
  res.json(locations.map((l) => ({
    ...l, id: String(l._id),
    classes: classes.filter((c) => String(c.location) === String(l._id)).map((c) => ({ ...c, id: String(c._id) })),
  })));
}));

const timetable = requirePermission("timetable");

function cleanClass(body) {
  const value = validate(schema.classFields, body);
  if (!value.day && !value.date) throw new HttpError(400, "Choose a day, or a date for a one-time class.", { day: "Choose a day, or enter a date." });
  if (value.endTime <= value.startTime) throw new HttpError(400, "The end time must be after the start time.", { endTime: "Must be after the start time." });
  if (value.date) value.day = schema.DAYS[(new Date(`${value.date}T00:00:00Z`).getUTCDay() + 6) % 7];
  return value;
}

router.post("/locations", timetable, wrap(async (req, res) => {
  const value = await clean(schema.locationFields, req.body);
  const doc = await Location.create({ ...value, order: await nextOrder(Location, {}) });
  invalidate();
  await record(req, { action: "create", entity: "location", entityId: doc._id, label: doc.name.en });
  res.status(201).json({ id: String(doc._id) });
}));

router.put("/locations/order", timetable, wrap(async (req, res) => {
  await reorder(Location, {}, req.body?.ids);
  await record(req, { action: "reorder", entity: "location", label: "Locations" });
  res.json({ ok: true });
}));

router.put("/locations/:id", timetable, wrap(async (req, res) => {
  const doc = await find(Location, req.params.id, "location");
  const before = doc.toObject();
  doc.set(await clean(schema.locationFields, req.body));
  await doc.save();
  invalidate();
  await record(req, { action: "update", entity: "location", entityId: doc._id, label: doc.name.en, before, after: doc.toObject() });
  res.json({ ok: true });
}));

router.delete("/locations/:id", timetable, wrap(async (req, res) => {
  const doc = await find(Location, req.params.id, "location");
  const { deletedCount } = await ClassEntry.deleteMany({ location: doc._id });
  await doc.deleteOne();
  invalidate();
  await record(req, {
    action: "delete", entity: "location", entityId: doc._id, label: doc.name.en,
    changes: [{ field: "classes", before: String(deletedCount), after: "0" }],
  });
  res.json({ ok: true });
}));

const classLabel = (c, l) => `${c.category.en} ${c.year}, ${c.date || c.day} ${c.startTime} (${l?.name.en || "deleted location"})`;

router.post("/locations/:id/classes", timetable, wrap(async (req, res) => {
  const location = await find(Location, req.params.id, "location");
  const value = cleanClass(req.body);
  const doc = await ClassEntry.create({ ...value, location: location._id, order: await nextOrder(ClassEntry, { location: location._id }) });
  invalidate();
  await record(req, { action: "create", entity: "class", entityId: doc._id, label: classLabel(doc, location) });
  res.status(201).json({ id: String(doc._id) });
}));

router.put("/locations/:id/classes/order", timetable, wrap(async (req, res) => {
  const location = await find(Location, req.params.id, "location");
  await reorder(ClassEntry, { location: location._id }, req.body?.ids);
  await record(req, { action: "reorder", entity: "class", entityId: location._id, label: `Classes at ${location.name.en}` });
  res.json({ ok: true });
}));

router.put("/classes/:id", timetable, wrap(async (req, res) => {
  const doc = await find(ClassEntry, req.params.id, "class");
  const before = doc.toObject();
  doc.set(cleanClass(req.body));
  await doc.save();
  invalidate();
  const label = classLabel(doc, await Location.findById(doc.location));
  await record(req, { action: "update", entity: "class", entityId: doc._id, label, before, after: doc.toObject() });
  res.json({ ok: true });
}));

router.delete("/classes/:id", timetable, wrap(async (req, res) => {
  const doc = await find(ClassEntry, req.params.id, "class");
  await doc.deleteOne();
  invalidate();
  await record(req, { action: "delete", entity: "class", entityId: doc._id, label: classLabel(doc, await Location.findById(doc.location)) });
  res.json({ ok: true });
}));

// ---------- Posts ----------

const posts = requirePermission("posts");

async function cleanPost(body) {
  const value = await clean(schema.postFields, body);
  if (!value.image && (value.kind === "highlight" || !value.showText)) {
    throw new HttpError(400, "Choose a featured image.", {
      image: value.kind === "highlight" ? "The carousel needs an image." : "Choose an image, or show the title and text.",
    });
  }
  return value;
}

function parsePublishAt(raw) {
  if (raw === undefined || raw === null || raw === "") return new Date();
  const date = new Date(raw);
  if (typeof raw !== "string" || Number.isNaN(date.getTime())) {
    throw new HttpError(400, "Enter a valid publication date.", { publishAt: "Enter a valid date and time." });
  }
  return date;
}

const mayPublish = (req) => {
  if (!can(req.user, "publish")) throw new HttpError(403, "Your account does not have permission to publish or change published posts.");
};

router.get("/posts", wrap(async (req, res) => {
  const docs = await Post.find().sort({ status: 1, publishAt: -1, updatedAt: -1 }).lean();
  res.json(docs.map((p) => ({ ...p, id: String(p._id) })));
}));

router.post("/posts", posts, wrap(async (req, res) => {
  const value = await cleanPost(req.body);
  const doc = await Post.create({ ...value, updatedByName: req.user.name });
  await record(req, { action: "create", entity: "post", entityId: doc._id, label: doc.title.en });
  res.status(201).json({ id: String(doc._id) });
}));

router.put("/posts/:id", posts, wrap(async (req, res) => {
  const doc = await find(Post, req.params.id, "post");
  if (doc.status === "published") mayPublish(req);
  const before = doc.toObject();
  doc.set({ ...(await cleanPost(req.body)), updatedByName: req.user.name });
  if (doc.status === "published" && req.body.publishAt) doc.publishAt = parsePublishAt(req.body.publishAt);
  await doc.save();
  invalidate();
  await record(req, { action: "update", entity: "post", entityId: doc._id, label: doc.title.en, before, after: doc.toObject() });
  res.json({ ok: true });
}));

router.post("/posts/:id/publish", posts, wrap(async (req, res) => {
  mayPublish(req);
  const doc = await find(Post, req.params.id, "post");
  const publishAt = parsePublishAt(req.body?.publishAt);
  await cleanPost(doc.toObject());
  doc.set({ status: "published", publishAt, updatedByName: req.user.name });
  await doc.save();
  invalidate();
  await record(req, {
    action: "publish", entity: "post", entityId: doc._id, label: doc.title.en,
    changes: [{ field: "publishAt", before: "", after: publishAt.toISOString() }],
  });
  res.json({ ok: true });
}));

router.post("/posts/:id/unpublish", posts, wrap(async (req, res) => {
  mayPublish(req);
  const doc = await find(Post, req.params.id, "post");
  doc.set({ status: "draft", updatedByName: req.user.name });
  await doc.save();
  invalidate();
  await record(req, { action: "unpublish", entity: "post", entityId: doc._id, label: doc.title.en });
  res.json({ ok: true });
}));

router.delete("/posts/:id", posts, wrap(async (req, res) => {
  const doc = await find(Post, req.params.id, "post");
  if (doc.status === "published") mayPublish(req);
  await doc.deleteOne();
  invalidate();
  await record(req, { action: "delete", entity: "post", entityId: doc._id, label: doc.title.en, before: doc.toObject(), after: { deleted: "yes" } });
  res.json({ ok: true });
}));

// ---------- Media ----------

const tmpDir = path.join(config.uploadDir, ".tmp");
fs.mkdirSync(tmpDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({ destination: tmpDir, filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex")) }),
  limits: { fileSize: config.maxVideoBytes, files: 1, fields: 5, fieldSize: 2000 },
  defParamCharset: "utf8",
}).single("file");

const receive = (req, res, next) => upload(req, res, (err) => {
  if (err?.code === "LIMIT_FILE_SIZE") return next(new HttpError(400, "Files can be at most 100 MB."));
  if (err) return next(err);
  next(req.file ? undefined : new HttpError(400, "Choose a file to upload."));
});

const mediaView = (m, used) => ({
  id: String(m._id), url: mediaUrl(m), kind: m.kind, mime: m.mime, size: m.size, alt: m.alt,
  originalName: m.originalName, uploadedByName: m.uploadedByName, createdAt: m.createdAt, usedIn: used(m._id),
});
const manageMedia = requirePermission("media");

router.get("/media", wrap(async (req, res) => {
  const [docs, used] = await Promise.all([Media.find().sort({ createdAt: -1, _id: -1 }).lean(), media.usage()]);
  res.json(docs.map((m) => mediaView(m, used)));
}));

router.post("/media", manageMedia, receive, wrap(async (req, res) => {
  const file = await media.accept(req.file);
  const doc = await Media.create({ ...file, originalName: req.file.originalname.slice(0, 200), uploadedByName: req.user.name });
  await record(req, { action: "upload", entity: "media", entityId: doc._id, label: doc.originalName });
  res.status(201).json(mediaView(doc, () => []));
}));

router.put("/media/:id", manageMedia, wrap(async (req, res) => {
  const doc = await find(Media, req.params.id, "file");
  const before = doc.toObject();
  doc.alt = validate([{ key: "alt", label: "Description", type: "string", max: 300 }], req.body).alt;
  await doc.save();
  invalidate();
  await record(req, { action: "update", entity: "media", entityId: doc._id, label: doc.originalName, before, after: doc.toObject() });
  res.json({ ok: true });
}));

// The record keeps its id, so every section using the file shows the new one.
router.post("/media/:id/replace", manageMedia, receive, wrap(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) {
    fs.rmSync(req.file.path, { force: true });
    throw new HttpError(404, "This file no longer exists.");
  }
  const file = await media.accept(req.file, doc.kind);
  const old = { filename: doc.filename, originalName: doc.originalName };
  doc.set({ ...file, originalName: req.file.originalname.slice(0, 200), uploadedByName: req.user.name });
  await doc.save();
  invalidate();
  await media.removeFile(old.filename);
  await record(req, {
    action: "replace", entity: "media", entityId: doc._id, label: doc.originalName,
    changes: [{ field: "file", before: old.originalName, after: doc.originalName }],
  });
  res.json(mediaView(doc, await media.usage()));
}));

router.delete("/media/:id", manageMedia, wrap(async (req, res) => {
  const doc = await find(Media, req.params.id, "file");
  const used = (await media.usage())(doc._id);
  if (used.length) throw new HttpError(409, `This file is still used in: ${used.join(", ")}. Replace it there first.`);
  await doc.deleteOne();
  await media.removeFile(doc.filename);
  invalidate();
  await record(req, { action: "delete", entity: "media", entityId: doc._id, label: doc.originalName });
  res.json({ ok: true });
}));

// ---------- Navigation ----------

const MENUS = ["header", "footer", "features"];
const navigation = requirePermission("navigation");

router.get("/navigation", wrap(async (req, res) => {
  const docs = await NavItem.find().sort("order").lean();
  res.json(Object.fromEntries(MENUS.map((m) => [m, docs.filter((d) => d.menu === m).map((d) => ({ ...d, id: String(d._id) }))])));
}));

const checkMenu = (menu) => {
  if (!MENUS.includes(menu)) throw new HttpError(404, "This menu does not exist.");
  return menu;
};

router.post("/navigation/:menu", navigation, wrap(async (req, res) => {
  const menu = checkMenu(req.params.menu);
  const doc = await NavItem.create({ ...validate(schema.navFields, req.body), menu, order: await nextOrder(NavItem, { menu }) });
  invalidate();
  await record(req, { action: "create", entity: "navigation", entityId: doc._id, label: `${doc.label.en} (${menu} menu)` });
  res.status(201).json({ id: String(doc._id) });
}));

router.put("/navigation/:menu/order", navigation, wrap(async (req, res) => {
  const menu = checkMenu(req.params.menu);
  await reorder(NavItem, { menu }, req.body?.ids);
  await record(req, { action: "reorder", entity: "navigation", label: `${menu} menu` });
  res.json({ ok: true });
}));

router.put("/navigation-items/:id", navigation, wrap(async (req, res) => {
  const doc = await find(NavItem, req.params.id, "menu item");
  const before = doc.toObject();
  doc.set(validate(schema.navFields, req.body));
  await doc.save();
  invalidate();
  await record(req, { action: "update", entity: "navigation", entityId: doc._id, label: `${doc.label.en} (${doc.menu} menu)`, before, after: doc.toObject() });
  res.json({ ok: true });
}));

router.delete("/navigation-items/:id", navigation, wrap(async (req, res) => {
  const doc = await find(NavItem, req.params.id, "menu item");
  await doc.deleteOne();
  invalidate();
  await record(req, { action: "delete", entity: "navigation", entityId: doc._id, label: `${doc.label.en} (${doc.menu} menu)` });
  res.json({ ok: true });
}));

// ---------- Settings and system ----------

function settingsRoute(url, key, fields, label, guard) {
  router.get(url, guard, wrap(async (req, res) => {
    const doc = await Setting.findOne({ key }).lean();
    res.json({ value: doc?.value || {}, ...(key === "system" && { mailConfigured: mailer.isConfigured() }) });
  }));
  router.put(url, guard, wrap(async (req, res) => {
    const value = await clean(fields, req.body);
    const before = (await Setting.findOne({ key }).lean())?.value;
    await Setting.updateOne({ key }, { value }, { upsert: true });
    invalidate();
    await record(req, { action: "update", entity: "settings", entityId: key, label, before: before || {}, after: value });
    res.json({ value });
  }));
}
settingsRoute("/settings", "site", schema.siteSettings, "Website settings", requirePermission("settings"));
settingsRoute("/system", "system", schema.systemSettings, "System settings", requireSuperAdmin);

router.post("/system/test-email", requireSuperAdmin, wrap(async (req, res) => {
  try {
    await mailer.send({ subject: "BioZone test email", text: "Email from the BioZone website is working." });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error("Test email failed:", err.message);
    throw new HttpError(502, "The mail server refused the message. Check the email account details on the server.");
  }
  res.json({ ok: true });
}));

router.get("/backups", requireSuperAdmin, wrap(async (req, res) => res.json(await backup.list())));

router.post("/backups", requireSuperAdmin, wrap(async (req, res) => {
  const name = await backup.create();
  await record(req, { action: "create", entity: "backup", label: name });
  res.status(201).json({ name });
}));

router.get("/backups/:name", requireSuperAdmin, wrap(async (req, res) => {
  const { name } = req.params;
  if (!(await backup.list()).some((b) => b.name === name)) throw new HttpError(404, "This backup no longer exists.");
  await record(req, { action: "download", entity: "backup", label: name });
  res.download(path.join(config.backupDir, name));
}));

// ---------- Administrators ----------

const ROLES = ["super_admin", "content_admin"];
const userView = (u) => ({
  id: String(u._id), name: u.name, email: u.email, role: u.role, permissions: [...u.permissions], active: u.active,
  mustChangePassword: u.mustChangePassword, lastLoginAt: u.lastLoginAt, createdAt: u.createdAt,
});

const temporaryPassword = () => crypto.randomBytes(12).toString("base64url");

function cleanUser(body) {
  const { name, email } = validate([
    { key: "name", label: "Name", type: "string", required: true, max: 80 },
    { key: "email", label: "Email", type: "string", required: true, format: "email", max: 254 },
  ], body);
  if (!ROLES.includes(body.role)) throw new HttpError(400, "Choose a role.", { role: "Choose a role." });
  const known = schema.PERMISSIONS.map((p) => p.key);
  const permissions = body.role === "super_admin" ? [] : known.filter((p) => Array.isArray(body.permissions) && body.permissions.includes(p));
  return { name, email: email.toLowerCase(), role: body.role, permissions };
}

const duplicate = (err) => {
  throw err.code === 11000 ? new HttpError(409, "Another account already uses this email.", { email: "Already in use." }) : err;
};

router.get("/users", requireSuperAdmin, wrap(async (req, res) => res.json((await User.find().sort("createdAt")).map(userView))));

router.post("/users", requireSuperAdmin, wrap(async (req, res) => {
  const value = cleanUser(req.body || {});
  const password = temporaryPassword();
  const user = await User.create({ ...value, passwordHash: await bcrypt.hash(password, ROUNDS) }).catch(duplicate);
  await record(req, { action: "create", entity: "user", entityId: user._id, label: user.email });
  res.status(201).json({ user: userView(user), temporaryPassword: password });
}));

router.put("/users/:id", requireSuperAdmin, wrap(async (req, res) => {
  const user = await find(User, req.params.id, "account");
  const value = cleanUser(req.body || {});
  const active = req.body.active !== false;
  // This also guarantees that one active Super Admin always remains.
  if (user._id.equals(req.user._id) && (!active || value.role !== "super_admin")) {
    throw new HttpError(400, "You cannot deactivate or demote your own account.");
  }
  const before = userView(user);
  user.set({ ...value, active });
  await user.save().catch(duplicate);
  if (!active) await Session.deleteMany({ user: user._id });
  const action = before.active === active ? "update" : active ? "activate" : "deactivate";
  await record(req, { action, entity: "user", entityId: user._id, label: user.email, before, after: userView(user) });
  res.json(userView(user));
}));

router.post("/users/:id/reset-password", requireSuperAdmin, wrap(async (req, res) => {
  const user = await find(User, req.params.id, "account");
  if (user._id.equals(req.user._id)) throw new HttpError(400, "Change your own password under My account.");
  const password = temporaryPassword();
  user.set({ passwordHash: await bcrypt.hash(password, ROUNDS), mustChangePassword: true, failedLogins: 0, lockedUntil: undefined });
  await user.save();
  await Session.deleteMany({ user: user._id });
  await record(req, { action: "password_reset", entity: "user", entityId: user._id, label: user.email });
  res.json({ temporaryPassword: password });
}));

// ---------- Activity log ----------

router.get("/audit", requireSuperAdmin, wrap(async (req, res) => {
  const { actor, action, entity, from, to } = req.query;
  const filter = {};
  if (typeof actor === "string" && isValidObjectId(actor)) filter.actor = actor;
  if (typeof action === "string" && action) filter.action = action;
  if (typeof entity === "string" && entity) filter.entity = entity;
  for (const [op, raw] of [["$gte", from], ["$lt", to]]) {
    const date = typeof raw === "string" && raw ? new Date(raw) : null;
    if (date && !Number.isNaN(date.getTime())) filter.at = { ...filter.at, [op]: date };
  }
  const size = 25;
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const [items, total, actions, entities] = await Promise.all([
    AuditLog.find(filter).sort({ at: -1, _id: -1 }).skip((page - 1) * size).limit(size).lean(),
    AuditLog.countDocuments(filter),
    AuditLog.distinct("action"),
    AuditLog.distinct("entity"),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / size)), actions, entities });
}));

module.exports = router;
