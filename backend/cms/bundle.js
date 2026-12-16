const { Page, Section, Location, ClassEntry, Post, Media, NavItem, Setting } = require("../models");
const { sectionTypes, siteSettings, seoFields, locationFields, classFields, postFields, navFields } = require("./schema");

function formatTime(t) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const mediaUrl = (m) => `/uploads/${m.filename}`;

// Text without a Sinhala version shows in English, unless the field allows a blank.
const localised = (f, v) => (v && !v.si && !f.blankSinhala ? { en: v.en, si: v.en } : v);

// Replaces media ids with the file's current address, so replacing a file in the
// library updates every place that uses it.
function resolve(fields, data, media) {
  const out = {};
  for (const f of fields) {
    const v = data?.[f.key];
    if (f.type === "image" || f.type === "video") {
      const m = v && media.get(String(v));
      out[f.key] = m ? { url: mediaUrl(m), alt: m.alt || "" } : null;
    } else if (f.type === "list") {
      out[f.key] = (v || []).map((item) => resolve(f.fields, item, media));
    } else if (f.type === "text" || f.type === "textarea") {
      out[f.key] = localised(f, v);
    } else {
      out[f.key] = v;
    }
  }
  return out;
}

async function build({ preview = false, postId = null } = {}) {
  const now = new Date();
  const postFilter = { status: "published", publishAt: { $lte: now } };
  const [pages, sections, locations, classes, posts, mediaDocs, nav, site, next] = await Promise.all([
    Page.find().sort("order").lean(),
    Section.find({ visible: true }).sort("order").lean(),
    Location.find({ visible: true }).sort("order").lean(),
    ClassEntry.find({ visible: true }).sort("order").lean(),
    Post.find(preview && postId ? { $or: [postFilter, { _id: postId }] } : postFilter).sort({ publishAt: -1, _id: -1 }).lean(),
    Media.find().lean(),
    NavItem.find({ visible: true }).sort("order").lean(),
    Setting.findOne({ key: "site" }).lean(),
    Post.findOne({ status: "published", publishAt: { $gt: now } }).sort("publishAt").lean(),
  ]);
  const media = new Map(mediaDocs.map((m) => [String(m._id), m]));

  const bundle = {
    settings: resolve(siteSettings, site?.value, media),
    pages: {},
    nav: { header: [], footer: [], features: [] },
    locations: locations.map((l) => ({
      id: String(l._id),
      ...resolve(locationFields.filter((f) => f.key !== "visible"), l, media),
      classes: classes
        .filter((c) => String(c.location) === String(l._id))
        .map((c) => {
          const { category, year, medium, day, date, description } = resolve(classFields, c, media);
          return { category, year, medium, day, date, description, time: `${formatTime(c.startTime)} - ${formatTime(c.endTime)}` };
        }),
    })),
    posts: { announcement: [], highlight: [] },
  };

  for (const p of pages) {
    bundle.pages[p.slug] = { path: p.path, seo: resolve(seoFields, p.seo, media), sections: [] };
  }
  for (const s of sections) {
    const content = preview ? s.draft : s.published;
    const type = sectionTypes[s.type];
    if (!content || !type || !bundle.pages[s.page]) continue;
    bundle.pages[s.page].sections.push({ key: s.key, type: s.type, content: resolve(type.fields, content, media) });
  }
  for (const n of nav) {
    const { label, url, newTab } = resolve(navFields, n, media);
    bundle.nav[n.menu].push({ label, url, newTab });
  }
  for (const p of posts) {
    const { title, body, showText, image } = resolve(postFields, p, media);
    bundle.posts[p.kind].push({ id: String(p._id), title, body, showText, image, publishAt: p.publishAt });
  }
  return { bundle, nextChange: next?.publishAt || null };
}

// Cleared on every change. The short lifetime also covers changes made outside
// this process, and scheduled posts end it at their publish time.
const MAX_AGE_MS = 30_000;
let cache = null;
let generation = 0;

async function getPublicBundle() {
  if (cache && cache.expires > Date.now()) return cache.bundle;
  const started = generation;
  const { bundle, nextChange } = await build();
  const expires = Math.min(Date.now() + MAX_AGE_MS, nextChange ? nextChange.getTime() : Infinity);
  // A change made while building must not be hidden behind the older result.
  if (started === generation) cache = { bundle, expires };
  return bundle;
}

function invalidate() {
  generation += 1;
  cache = null;
}

module.exports = { getPublicBundle, buildPreview: (postId) => build({ preview: true, postId }).then((r) => r.bundle), invalidate, formatTime, mediaUrl };
