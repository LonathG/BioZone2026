// Imports the original website content. Does nothing if content already exists.
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const config = require("../config");
const schema = require("../cms/schema");
const { validate } = require("../cms/validate");
const { sniff } = require("../lib/media");
const { Page, Section, Location, ClassEntry, Post, Media, NavItem, Setting } = require("../models");
const data = require("./data");

const mediaDir = path.join(__dirname, "media");

async function importMedia() {
  const ids = new Map();
  for (const name of (await fs.readdir(mediaDir)).sort()) {
    const file = path.join(mediaDir, name);
    const handle = await fs.open(file);
    const buf = Buffer.alloc(32);
    await handle.read(buf, 0, 32, 0);
    await handle.close();
    const [kind, mime, ext] = sniff(buf);
    // Predictable names: the website's built-in fallback content refers to them.
    const filename = `original-${path.parse(name).name.toLowerCase()}.${ext}`;
    await fs.copyFile(file, path.join(config.uploadDir, filename));
    const doc = await Media.create({ filename, originalName: name, kind, mime, size: (await fs.stat(file)).size, alt: "", uploadedByName: "Original website" });
    ids.set(name, String(doc._id));
  }
  return ids;
}

function linkMedia(fields, value, ids) {
  const out = { ...value };
  for (const f of fields) {
    const v = value[f.key];
    if ((f.type === "image" || f.type === "video") && v) {
      if (!ids.has(v)) throw new Error(`Missing original file: ${v}`);
      out[f.key] = ids.get(v);
    }
    if (f.type === "list" && v) out[f.key] = v.map((item) => linkMedia(f.fields, item, ids));
  }
  return out;
}

async function seed() {
  if (await Page.exists({})) return false;
  await fs.mkdir(config.uploadDir, { recursive: true });
  // Clears what an interrupted import may have left. Pages are written last.
  for (const M of [Section, Location, ClassEntry, Post, Media, NavItem, Setting]) await M.deleteMany({});

  const ids = await importMedia();
  const ready = (fields, value) => validate(fields, linkMedia(fields, value, ids));
  const now = new Date();

  const orders = {};
  for (const s of data.sections) {
    const content = ready(schema.sectionTypes[s.type].fields, s.content);
    const order = (orders[s.page] = (orders[s.page] ?? -1) + 1);
    await Section.create({ page: s.page, key: s.key, type: s.type, name: s.name, order, draft: content, published: content, publishedAt: now });
  }
  for (const [order, { classes, ...l }] of data.locations.entries()) {
    const location = await Location.create({ ...ready(schema.locationFields, l), order });
    await ClassEntry.insertMany(classes.map((c, i) => ({ ...validate(schema.classFields, c), location: location._id, order: i })));
  }
  const menus = {};
  for (const n of data.navItems) {
    const order = (menus[n.menu] = (menus[n.menu] ?? -1) + 1);
    await NavItem.create({ ...validate(schema.navFields, n), menu: n.menu, order });
  }
  for (const p of data.posts) await Post.create({ ...p, ...ready(schema.postFields, p) });
  await Setting.create({ key: "site", value: ready(schema.siteSettings, data.site) });
  await Setting.create({ key: "system", value: validate(schema.systemSettings, data.system) });
  for (const [order, p] of data.pages.entries()) await Page.create({ ...p, seo: ready(schema.seoFields, p.seo), order });
  return true;
}

module.exports = seed;
