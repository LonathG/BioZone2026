// Runs the real server against a real, temporary MongoDB.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "biozone-test-"));
Object.assign(process.env, {
  NODE_ENV: "test", UPLOAD_DIR: path.join(tmp, "uploads"), BACKUP_DIR: path.join(tmp, "backups"),
  FRONTEND_DIST: path.join(tmp, "dist"), SITE_URL: "https://example.test", SMTP_USER: "", SMTP_PASS: "", TRUST_PROXY: "0",
});
fs.mkdirSync(process.env.FRONTEND_DIST);
fs.writeFileSync(
  path.join(process.env.FRONTEND_DIST, "index.html"),
  "<html><head><!-- cms:head --><title>old</title><!-- /cms:head --></head><body></body></html>"
);

const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const models = require("../models");
const { createAdmin } = require("../lib/accounts");

let mongo, server, base, superAdmin, owner;

function client() {
  let cookie = "";
  const call = async (method, url, body, { origin = base, raw } = {}) => {
    const isForm = body instanceof FormData;
    const res = await fetch(base + url, {
      method,
      headers: { ...(cookie && { cookie }), ...(origin && { origin }), ...(body && !isForm && { "content-type": "application/json" }) },
      body: isForm ? body : body && JSON.stringify(body),
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("bz_session="));
    if (set) cookie = set.split(";")[0];
    const text = await res.text();
    let data = text;
    if (!raw) try { data = JSON.parse(text); } catch { /* keep text */ }
    return { status: res.status, data, headers: res.headers };
  };
  return {
    get: (u, o) => call("GET", u, undefined, o), post: (u, b, o) => call("POST", u, b, o),
    put: (u, b, o) => call("PUT", u, b, o), del: (u, o) => call("DELETE", u, undefined, o),
    get cookie() { return cookie; }, set cookie(v) { cookie = v; },
  };
}

const PASSWORD = "correct horse battery";
async function signIn(email, temporary) {
  const c = client();
  const res = await c.post("/api/auth/login", { email, password: temporary });
  assert.equal(res.status, 200);
  assert.equal(res.data.user.mustChangePassword, true);
  assert.equal((await c.get("/api/admin/pages")).status, 403, "blocked until the password is changed");
  assert.equal((await c.post("/api/auth/password", { currentPassword: temporary, newPassword: PASSWORD })).status, 200);
  return c;
}

const content = async () => (await client().get("/api/content")).data;
const sectionOf = async (c, key) => {
  const pages = (await c.get("/api/admin/pages")).data;
  const s = pages.flatMap((p) => p.sections).find((x) => x.key === key);
  return (await c.get(`/api/admin/sections/${s.id}`)).data;
};
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const png = (extra = "") => new Blob([Buffer.from(PIXEL, "base64"), extra]);
const form = (blob, name = "photo.png") => { const f = new FormData(); f.append("file", blob, name); return f; };
const lastLog = () => models.AuditLog.findOne().sort({ at: -1, _id: -1 }).lean();

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  assert.equal(await require("../seed")(), true);
  assert.equal(await require("../seed")(), false, "seeding twice changes nothing");
  const p1 = await createAdmin({ role: "super_admin", name: "Dev", email: "dev@example.test" });
  const p2 = await createAdmin({ role: "content_admin", name: "Owner", email: "owner@example.test" });
  server = require("../app").listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
  superAdmin = await signIn("dev@example.test", p1);
  owner = await signIn("owner@example.test", p2);
}, { timeout: 120000 });

after(async () => {
  server?.closeAllConnections();
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("public content carries all the original pages", async () => {
  const c = await content();
  assert.deepEqual(c.pages.home.sections.map((s) => s.key), [
    "hero", "accolades", "announcements", "locations", "gallery", "faq", "about", "highlights", "contact", "footer",
  ]);
  assert.equal(c.locations.length, 4);
  assert.equal(c.locations.flatMap((l) => l.classes).length, 26);
  assert.equal(c.locations[0].classes[0].time, "8:00 AM - 12:00 PM");
  assert.equal(c.pages.gallery.sections[0].content.photos.length, 44);
  const image = c.pages.home.sections[0].content.portrait.url;
  const res = await fetch(base + image);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.ok(!JSON.stringify(c).includes("contactRecipient"), "system settings stay private");
});

test("every admin route refuses visitors", async () => {
  const router = require("../router/admin");
  const id = String(new mongoose.Types.ObjectId());
  let checked = 0;
  for (const layer of router.stack.filter((l) => l.route)) {
    for (const method of Object.keys(layer.route.methods)) {
      const url = layer.route.path.replace(/:id/, id).replace(/:slug/, "home").replace(/:menu/, "header").replace(/:name/, "x");
      const res = await fetch(`${base}/api/admin${url}`, { method: method.toUpperCase(), headers: { origin: base } });
      assert.equal(res.status, 401, `${method} ${url}`);
      checked += 1;
    }
  }
  assert.ok(checked > 45, `${checked} routes`);
  for (const old of ["/api/auth/admin/register", "/api/auth/admin/login", "/api/send-email", "/api/admin/add"]) {
    assert.ok([401, 404].includes((await client().post(old, { email: "a@b.co", password: "x" })).status), old);
  }
});

test("the content admin cannot reach accounts, system options or the activity log", async () => {
  const id = String((await models.User.findOne({ email: "dev@example.test" }))._id);
  const body = { name: "X", email: "x@example.test", role: "super_admin" };
  const denied = [
    ["get", "/users"], ["post", "/users", body], ["put", `/users/${id}`, body], ["post", `/users/${id}/reset-password`, {}],
    ["get", "/audit"], ["get", "/system"], ["put", "/system", { contactRecipient: "x@example.test" }], ["post", "/system/test-email", {}],
    ["get", "/backups"], ["post", "/backups", {}], ["get", "/backups/x"], ["get", "/settings"], ["put", "/settings", {}],
  ];
  for (const [method, url, data] of denied) assert.equal((await owner[method](`/api/admin${url}`, data)).status, 403, `${method} ${url}`);
  assert.equal(await models.User.countDocuments(), 2);
  for (const url of ["/overview", "/pages", "/timetable", "/posts", "/media", "/navigation", "/schema"]) {
    assert.equal((await owner.get(`/api/admin${url}`)).status, 200, url);
  }
  const { activity } = (await owner.get("/api/admin/overview")).data;
  assert.ok(activity.every((a) => a.actorEmail === "owner@example.test"), "sees only their own activity");
});

test("permissions are enforced one by one and apply at once", async () => {
  const user = (await superAdmin.get("/api/admin/users")).data.find((u) => u.email === "owner@example.test");
  const set = (permissions) => superAdmin.put(`/api/admin/users/${user.id}`, { ...user, permissions });
  const hero = await sectionOf(owner, "hero");
  const attempts = {
    content: () => owner.put(`/api/admin/sections/${hero.id}`, { rev: -1 }),
    timetable: () => owner.post("/api/admin/locations", {}),
    posts: () => owner.post("/api/admin/posts", {}),
    media: () => owner.post("/api/admin/media", new FormData()),
    navigation: () => owner.post("/api/admin/navigation/nope", {}),
    seo: () => owner.put("/api/admin/pages/nope/seo", {}),
    settings: () => owner.put("/api/admin/settings", {}),
  };
  await set([]);
  for (const [name, attempt] of Object.entries(attempts)) assert.equal((await attempt()).status, 403, `${name} without permission`);
  for (const [name, attempt] of Object.entries(attempts)) {
    await set([name]);
    assert.notEqual((await attempt()).status, 403, `${name} with permission`);
  }
  // Editing without publishing
  await set(["content", "posts"]);
  assert.equal((await owner.post(`/api/admin/sections/${hero.id}/publish`, { rev: hero.rev })).status, 403);
  assert.equal((await owner.post(`/api/admin/sections/${hero.id}/visibility`, { visible: false })).status, 403);
  const live = (await owner.get("/api/admin/posts")).data.find((p) => p.status === "published");
  assert.equal((await owner.put(`/api/admin/posts/${live.id}`, live)).status, 403);
  assert.equal((await owner.del(`/api/admin/posts/${live.id}`)).status, 403);
  // Unknown and reserved permissions cannot be granted
  assert.deepEqual((await set(["users", "audit", "system", "content"])).data.permissions, ["content"]);
  assert.equal((await set(user.permissions)).status, 200);
});

test("drafts stay private until published, and can be undone", async () => {
  const hero = await sectionOf(owner, "hero");
  const draft = structuredClone(hero.draft);
  draft.title.en = "NEW HEADLINE";
  draft.unknown = "dropped";
  const saved = await owner.put(`/api/admin/sections/${hero.id}`, { rev: hero.rev, content: draft });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.hasDraft, true);
  assert.equal(saved.data.draft.unknown, undefined);
  const title = async () => (await content()).pages.home.sections[0].content.title.en;
  assert.equal(await title(), "DR.CHARITHA MUNASINGHE");
  assert.equal((await owner.get("/api/admin/preview")).data.pages.home.sections[0].content.title.en, "NEW HEADLINE");

  const stale = await superAdmin.put(`/api/admin/sections/${hero.id}`, { rev: hero.rev, content: draft });
  assert.equal(stale.status, 409, "an older copy cannot overwrite a newer one");

  const published = await owner.post(`/api/admin/sections/${hero.id}/publish`, { rev: saved.data.rev });
  assert.equal(published.status, 200);
  assert.equal(await title(), "NEW HEADLINE");
  const log = await lastLog();
  assert.equal(log.action, "publish");
  assert.equal(log.actorEmail, "owner@example.test");
  assert.equal(log.entityId, hero.id);
  assert.deepEqual(log.changes, [{ field: "title.en", before: "DR.CHARITHA MUNASINGHE", after: "NEW HEADLINE" }]);

  const [old] = published.data.history;
  const restored = await owner.post(`/api/admin/sections/${hero.id}/restore`, old);
  assert.equal(restored.data.draft.title.en, "DR.CHARITHA MUNASINGHE");
  assert.equal((await owner.post(`/api/admin/sections/${hero.id}/publish`, { rev: restored.data.rev })).status, 200);
  assert.equal(await title(), "DR.CHARITHA MUNASINGHE");
});

test("every field of every section saves and reaches the public site", async () => {
  const { sectionTypes } = require("../cms/schema");
  const media = (await owner.get("/api/admin/media")).data;
  const pick = { image: media.find((m) => m.originalName === "9.jpg"), video: media.find((m) => m.kind === "video") };
  const change = (fields, value) => Object.fromEntries(fields.map((f) => {
    const v = value[f.key];
    const next = {
      text: () => ({ en: `${f.key} en`, si: `${f.key} si` }),
      textarea: () => ({ en: `${f.key}\nen`, si: `${f.key}\nsi` }),
      string: () => `${f.key} value`,
      url: () => "/gallery",
      image: () => pick.image.id,
      video: () => pick.video.id,
      number: () => Math.min(7, f.max ?? 7),
      boolean: () => !v,
      select: () => f.options.at(-1).value,
      list: () => v.map((item) => change(f.fields, item)),
    }[f.type]();
    return [f.key, next];
  }));
  const expected = (fields, value) => Object.fromEntries(fields.map((f) => {
    const v = value[f.key];
    if (f.type === "image" || f.type === "video") return [f.key, { url: pick[f.type].url, alt: "" }];
    if (f.type === "list") return [f.key, v.map((item) => expected(f.fields, item))];
    return [f.key, v];
  }));
  const pages = (await owner.get("/api/admin/pages")).data;
  for (const { id, key, type } of pages.flatMap((p) => p.sections)) {
    const s = (await owner.get(`/api/admin/sections/${id}`)).data;
    const { fields } = sectionTypes[type];
    const next = change(fields, s.draft);
    const saved = await owner.put(`/api/admin/sections/${id}`, { rev: s.rev, content: next });
    assert.equal(saved.status, 200, `${key}: ${JSON.stringify(saved.data)}`);
    const published = await owner.post(`/api/admin/sections/${id}/publish`, { rev: saved.data.rev });
    const shown = Object.values((await content()).pages).flatMap((p) => p.sections).find((x) => x.key === key);
    assert.deepEqual(shown.content, expected(fields, next), key);
    const back = await owner.post(`/api/admin/sections/${id}/restore`, published.data.history[0]);
    await owner.post(`/api/admin/sections/${id}/publish`, { rev: back.data.rev });
  }
});

test("invalid content is refused with the field named", async () => {
  const hero = await sectionOf(owner, "hero");
  const save = (patch) => owner.put(`/api/admin/sections/${hero.id}`, { rev: hero.rev, content: { ...hero.draft, ...patch } });
  let res = await save({ title: { en: " ", si: "" } });
  assert.equal(res.status, 400);
  assert.ok(res.data.fields["title.en"]);
  assert.match((await save({ portrait: String(new mongoose.Types.ObjectId()) })).data.message, /no longer in the media library/);
  const video = (await owner.get("/api/admin/media")).data.find((m) => m.kind === "video");
  assert.equal((await save({ portrait: video.id })).status, 400, "a video is not an image");
  for (const url of ["javascript:alert(1)", "//evil.test", "data:text/html,x", "java\nscript:alert(1)", "/\\evil.test"]) {
    res = await owner.post("/api/admin/navigation/header", { label: { en: "X" }, url });
    assert.equal(res.status, 400, url);
  }
});

test("sections can be added, ordered, hidden and deleted", async () => {
  const added = await owner.post("/api/admin/pages/home/sections", { type: "richText", name: "Seminar" });
  assert.equal(added.status, 201);
  const keys = async () => (await content()).pages.home.sections.map((s) => s.key);
  assert.ok(!(await keys()).includes(added.data.key), "not public before publishing");
  const s = (await owner.get(`/api/admin/sections/${added.data.id}`)).data;
  assert.equal((await owner.post(`/api/admin/sections/${s.id}/publish`, { rev: s.rev })).status, 200);
  assert.equal((await keys()).at(-2), added.data.key, "placed above the footer");

  const home = async () => (await owner.get("/api/admin/pages")).data.find((p) => p.slug === "home").sections;
  const ids = (await home()).map((x) => x.id);
  const moved = [ids[0], ids.at(-2), ...ids.slice(1, -2), ids.at(-1)];
  assert.equal((await owner.put("/api/admin/pages/home/order", { ids: moved })).status, 200);
  assert.equal((await keys())[1], added.data.key);
  assert.equal((await owner.put("/api/admin/pages/home/order", { ids: [...moved].reverse() })).status, 400);
  assert.equal((await owner.put("/api/admin/pages/home/order", { ids: moved.slice(1) })).status, 409);

  const faq = (await home()).find((x) => x.key === "faq");
  await owner.post(`/api/admin/sections/${faq.id}/visibility`, { visible: false });
  assert.ok(!(await keys()).includes("faq"));
  await owner.post(`/api/admin/sections/${faq.id}/visibility`, { visible: true });
  assert.ok((await keys()).includes("faq"));
  assert.equal((await owner.post(`/api/admin/sections/${ids[0]}/visibility`, { visible: false })).status, 400);
  assert.equal((await owner.del(`/api/admin/sections/${faq.id}`)).status, 400);
  assert.equal((await owner.del(`/api/admin/sections/${added.data.id}`)).status, 200);
  assert.ok(!(await keys()).includes(added.data.key));
  assert.equal((await owner.post("/api/admin/pages/home/sections", { type: "constructor", name: "X" })).status, 400);
});

test("timetable entries can be added, edited, ordered and deleted", async () => {
  const made = await owner.post("/api/admin/locations", {
    name: { en: "Kandy", si: "මහනුවර" }, address: { en: "Kandy" }, visible: true,
    mapUrl: '<iframe src="https://www.google.com/maps/embed?pb=!1m18&amp;x=1" width="600"></iframe>',
  });
  assert.equal(made.status, 201);
  const kandy = async () => (await content()).locations.find((l) => l.name.en === "Kandy");
  assert.equal((await kandy()).mapUrl, "https://www.google.com/maps/embed?pb=!1m18&x=1");
  const entry = { category: { en: "Theory", si: "" }, year: "2028", medium: "english", day: "Monday", startTime: "12:00", endTime: "14:30" };
  const url = `/api/admin/locations/${made.data.id}/classes`;
  const one = await owner.post(url, entry);
  const two = await owner.post(url, { ...entry, day: "", date: "2027-01-02" });
  assert.equal(one.status, 201);
  assert.deepEqual((await kandy()).classes.map((c) => [c.day, c.time]), [["Monday", "12:00 PM - 2:30 PM"], ["Saturday", "12:00 PM - 2:30 PM"]]);
  for (const bad of [{ endTime: "11:00" }, { startTime: "25:00" }, { day: "Someday" }, { day: "" }, { date: "2027-02-31" }, { medium: "tamil" }]) {
    assert.equal((await owner.post(url, { ...entry, ...bad })).status, 400, JSON.stringify(bad));
  }
  await owner.put(`/api/admin/classes/${one.data.id}`, { ...entry, startTime: "00:05", endTime: "01:00" });
  await owner.put(`${url}/order`, { ids: [two.data.id, one.data.id] });
  assert.deepEqual((await kandy()).classes.map((c) => c.time), ["12:00 PM - 2:30 PM", "12:05 AM - 1:00 AM"]);
  await owner.del(`/api/admin/classes/${two.data.id}`);
  assert.equal((await kandy()).classes.length, 1);
  const foreign = await owner.put(`/api/admin/locations/${made.data.id}`, { name: { en: "Kandy" }, mapUrl: "https://evil.test/maps/embed?" });
  assert.equal(foreign.status, 400);
  await owner.del(`/api/admin/locations/${made.data.id}`);
  assert.equal(await kandy(), undefined);
  assert.equal(await models.ClassEntry.countDocuments({ location: made.data.id }), 0);
});

test("posts are drafted, published, scheduled and unpublished", async () => {
  const image = (await owner.get("/api/admin/media")).data.find((m) => m.kind === "image").id;
  const post = { kind: "highlight", title: { en: "Seminar", si: "" }, body: { en: "Text" }, image, showText: true };
  const { id } = (await owner.post("/api/admin/posts", post)).data;
  const shown = async () => (await content()).posts.highlight.map((p) => p.title.en);
  assert.deepEqual(await shown(), []);
  assert.equal((await owner.get(`/api/admin/preview?post=${id}`)).data.posts.highlight.length, 1);
  await owner.post(`/api/admin/posts/${id}/publish`, {});
  assert.deepEqual(await shown(), ["Seminar"]);
  await owner.put(`/api/admin/posts/${id}`, { ...post, title: { en: "Seminar 2", si: "" } });
  assert.deepEqual(await shown(), ["Seminar 2"]);
  await owner.post(`/api/admin/posts/${id}/unpublish`, {});
  assert.deepEqual(await shown(), []);
  await owner.post(`/api/admin/posts/${id}/publish`, { publishAt: new Date(Date.now() + 1200).toISOString() });
  assert.deepEqual(await shown(), [], "scheduled posts wait");
  await new Promise((r) => setTimeout(r, 1500));
  assert.deepEqual(await shown(), ["Seminar 2"], "and appear on time without another change");
  assert.equal((await owner.post(`/api/admin/posts/${id}/publish`, { publishAt: "soon" })).status, 400);
  assert.equal((await owner.post("/api/admin/posts", { ...post, image: "" })).status, 400);
  assert.equal((await owner.del(`/api/admin/posts/${id}`)).status, 200);
  assert.deepEqual(await shown(), []);
});

test("media is uploaded, replaced everywhere and protected while in use", async () => {
  const up = await owner.post("/api/admin/media", form(png(), "../../evil.html"));
  assert.equal(up.status, 201, JSON.stringify(up.data));
  assert.match(up.data.url, /^\/uploads\/[0-9a-f]{32}\.png$/);
  const served = await fetch(base + up.data.url);
  assert.equal(served.headers.get("x-content-type-options"), "nosniff");

  const hero = await sectionOf(owner, "hero");
  const saved = await owner.put(`/api/admin/sections/${hero.id}`, { rev: hero.rev, content: { ...hero.draft, portrait: up.data.id } });
  await owner.post(`/api/admin/sections/${hero.id}/publish`, { rev: saved.data.rev });
  const portrait = async () => (await content()).pages.home.sections[0].content.portrait.url;
  assert.equal(await portrait(), up.data.url);
  const inUse = await owner.del(`/api/admin/media/${up.data.id}`);
  assert.equal(inUse.status, 409);
  assert.match(inUse.data.message, /Section: Hero/);

  const replaced = await owner.post(`/api/admin/media/${up.data.id}/replace`, form(png("x")));
  assert.equal(await portrait(), replaced.data.url);
  assert.notEqual(replaced.data.url, up.data.url);
  assert.equal((await fetch(base + up.data.url)).status, 404, "the old file is gone");

  const refused = [
    ["<html><script>alert(1)</script></html>______________", "a.png"],
    ['<svg xmlns="http://www.w3.org/2000/svg" onload="x()"/>', "a.svg"],
    ["x", "a.jpg"],
  ];
  for (const [bytes, name] of refused) {
    const res = await owner.post("/api/admin/media", form(new Blob([bytes], { type: "image/png" }), name));
    assert.equal(res.status, 400, name);
  }
  const video = (await owner.get("/api/admin/media")).data.find((m) => m.kind === "video");
  assert.equal((await owner.post(`/api/admin/media/${video.id}/replace`, form(png()))).status, 400);
  assert.deepEqual(fs.readdirSync(path.join(process.env.UPLOAD_DIR, ".tmp")), [], "refused uploads are removed");
  const free = (await owner.post("/api/admin/media", form(png()))).data;
  assert.equal((await owner.del(`/api/admin/media/${free.id}`)).status, 200);
  assert.equal((await fetch(base + free.url)).status, 404);
  for (const escape of ["/uploads/..%2f..%2fpackage.json", "/uploads/.tmp/"]) {
    assert.ok((await fetch(base + escape)).status >= 400, escape);
  }
});

test("navigation, SEO and settings reach the site", async () => {
  const nav = await owner.post("/api/admin/navigation/header", { label: { en: "FAQ", si: "" }, url: "#faq", visible: true });
  assert.equal((await content()).nav.header.at(-1).url, "#faq");
  const ids = (await owner.get("/api/admin/navigation")).data.header.map((n) => n.id);
  await owner.put("/api/admin/navigation/header/order", { ids: [nav.data.id, ...ids.slice(0, -1)] });
  assert.equal((await content()).nav.header[0].url, "#faq");
  await owner.put(`/api/admin/navigation-items/${nav.data.id}`, { label: { en: "Questions" }, url: "#faq", visible: true });
  assert.equal((await content()).nav.header[0].label.en, "Questions");
  await owner.del(`/api/admin/navigation-items/${nav.data.id}`);
  assert.equal((await content()).nav.header.length, 4);

  const page = (await owner.get("/api/admin/pages")).data.find((p) => p.slug === "gallery");
  await owner.put("/api/admin/pages/gallery/seo", { ...page.seo, title: 'Photos "<script>' });
  const html = (await client().get("/gallery", { raw: true })).data;
  assert.ok(html.includes("<title>Photos &#34;&#60;script&#62;</title>"));
  assert.ok(html.includes('property="og:image" content="https://example.test/uploads/'));
  assert.ok(!html.includes("<title>old"));
  const embedded = html.match(/id="cms-content">(.*?)<\/script>/s)[1];
  assert.equal(JSON.parse(embedded).pages.gallery.seo.title, 'Photos "<script>');
  assert.ok(!(await client().get("/admin", { raw: true })).data.includes("cms-content"));
  assert.ok((await client().get("/sitemap.xml", { raw: true })).data.includes("https://example.test/gallery"));

  const { value } = (await superAdmin.get("/api/admin/settings")).data;
  assert.equal((await superAdmin.put("/api/admin/settings", { ...value, email: "new@example.test" })).status, 200);
  assert.equal((await content()).settings.email, "new@example.test");
  assert.equal((await superAdmin.put("/api/admin/settings", { ...value, email: "nope" })).status, 400);
});

test("accounts are created, deactivated and reset by the super admin", async () => {
  const made = await superAdmin.post("/api/admin/users", { name: "Helper", email: "Helper@Example.test", role: "content_admin", permissions: ["posts"] });
  assert.equal(made.status, 201);
  assert.equal((await superAdmin.post("/api/admin/users", { name: "H", email: "helper@example.test", role: "content_admin" })).status, 409);
  const helper = await signIn("helper@example.test", made.data.temporaryPassword);
  assert.equal((await helper.get("/api/admin/posts")).status, 200);
  const url = `/api/admin/users/${made.data.user.id}`;
  await superAdmin.put(url, { ...made.data.user, active: false });
  assert.equal((await lastLog()).action, "deactivate");
  assert.equal((await helper.get("/api/admin/posts")).status, 401, "signed out at once");
  assert.equal((await client().post("/api/auth/login", { email: "helper@example.test", password: PASSWORD })).status, 401);
  await superAdmin.put(url, { ...made.data.user, active: true });
  const reset = await superAdmin.post(`${url}/reset-password`, {});
  await signIn("helper@example.test", reset.data.temporaryPassword);
  const me = (await superAdmin.get("/api/admin/users")).data.find((u) => u.email === "dev@example.test");
  assert.equal((await superAdmin.put(`/api/admin/users/${me.id}`, { ...me, active: false })).status, 400);
  assert.equal((await superAdmin.put(`/api/admin/users/${me.id}`, { ...me, role: "content_admin" })).status, 400);
  assert.ok(!JSON.stringify((await superAdmin.get("/api/admin/users")).data).includes("$2"), "no password hashes");
});

test("sessions, cross-site requests and lockout", async () => {
  const c = client();
  let res = await c.post("/api/auth/login", { email: "dev@example.test", password: PASSWORD });
  const setCookie = res.headers.getSetCookie().join();
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.ok(!(await models.Session.findOne({ tokenHash: c.cookie.split("=")[1] })), "only a hash is stored");
  for (const origin of ["https://evil.test", null, "null"]) {
    assert.equal((await c.post("/api/admin/backups", {}, { origin })).status, 403, String(origin));
  }
  const stolen = c.cookie;
  await c.post("/api/auth/logout");
  c.cookie = stolen;
  assert.equal((await c.get("/api/auth/me")).status, 401, "a signed-out session is dead");

  res = await client().post("/api/auth/login", { email: { $gt: "" }, password: { $gt: "" } });
  assert.equal(res.status, 400);
  await models.User.create({
    name: "L", email: "lock@example.test", role: "content_admin", passwordHash: await require("bcryptjs").hash(PASSWORD, 4),
  });
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await client().post("/api/auth/login", { email: "lock@example.test", password: "wrong" })).status, 401);
  }
  assert.equal((await client().post("/api/auth/login", { email: "lock@example.test", password: PASSWORD })).status, 401, "locked");
  assert.equal((await superAdmin.post("/api/auth/password", { currentPassword: PASSWORD, newPassword: "short" })).status, 400);
});

test("the activity log is complete, filterable and cannot be changed", async () => {
  const all = (await superAdmin.get("/api/admin/audit")).data;
  assert.ok(all.total > 50);
  assert.ok(all.items.every((i) => i.action && i.entity && i.at));
  const ownerId = String((await models.User.findOne({ email: "owner@example.test" }))._id);
  const filtered = (await superAdmin.get(`/api/admin/audit?actor=${ownerId}&action=publish&entity=post`)).data;
  assert.ok(filtered.total >= 1);
  assert.ok(filtered.items.every((i) => i.actorEmail === "owner@example.test" && i.action === "publish" && i.entity === "post"));
  for (const action of [
    "login", "login_failed", "logout", "password_change", "create", "update", "publish", "unpublish", "restore", "reorder",
    "hide", "show", "delete", "upload", "replace", "deactivate", "activate", "password_reset",
  ]) assert.ok(all.actions.includes(action), action);
  await assert.rejects(models.AuditLog.deleteMany({}));
  await assert.rejects(models.AuditLog.updateOne({}, { actorName: "x" }));
});

test("the contact form validates and reports a missing mail setup", async () => {
  const message = { name: "A", email: "a@example.test", subject: "Hi", message: "Hello" };
  assert.equal((await client().post("/api/contact", { ...message, email: "a@example.test\nBcc: x@y.zz" })).status, 400);
  assert.equal((await client().post("/api/contact", message)).status, 503);
  assert.equal((await client().post("/api/newsletter", { email: "nope" })).status, 400);
});

test("a backup restores content and leaves accounts alone", async () => {
  const { name } = (await superAdmin.post("/api/admin/backups", {})).data;
  const original = await content();
  const users = await models.User.countDocuments();
  await models.Section.deleteMany({});
  await models.Location.deleteMany({});
  const file = path.join(process.env.BACKUP_DIR, name);
  assert.ok(!fs.readFileSync(file, "utf8").includes("passwordHash"));
  await require("../lib/backup").restore(file);
  require("../cms/bundle").invalidate();
  assert.deepEqual(await content(), original);
  assert.equal(await models.User.countDocuments(), users);
  assert.equal((await superAdmin.get(`/api/admin/backups/${name}`)).status, 200);
  assert.equal((await superAdmin.get("/api/admin/backups/..%2f..%2fpackage.json")).status, 404);
});
