const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const config = require("../config");
const { Media, Section, Page, Location, Post, Setting } = require("../models");
const { HttpError } = require("../cms/validate");

// The type comes from the file's own bytes. The name and type sent by the
// browser are not trusted.
function sniff(buf) {
  const ascii = (a, b) => buf.toString("latin1", a, b);
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ["image", "image/jpeg", "jpg"];
  if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return ["image", "image/png", "png"];
  if (/^GIF8[79]a/.test(ascii(0, 6))) return ["image", "image/gif", "gif"];
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return ["image", "image/webp", "webp"];
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif" || brand === "avis") return ["image", "image/avif", "avif"];
    if (/^(isom|iso[2-9]|mp4[12]|avc1|M4V |MSNV|dash)$/.test(brand)) return ["video", "video/mp4", "mp4"];
  }
  if (buf.readUInt32BE(0) === 0x1a45dfa3) return ["video", "video/webm", "webm"];
  return null;
}

async function inspect(file) {
  const handle = await fs.open(file, "r");
  try {
    const buf = Buffer.alloc(32);
    await handle.read(buf, 0, 32, 0);
    return sniff(buf);
  } finally {
    await handle.close();
  }
}

const removeFile = (name) => fs.rm(path.join(config.uploadDir, name), { force: true });

// Checks an uploaded temporary file and moves it into place under a random name.
async function accept(file, requiredKind) {
  try {
    const type = await inspect(file.path);
    if (!type) throw new HttpError(400, "This file type is not supported. Use JPG, PNG, WebP, GIF or AVIF images, or MP4 or WebM videos.");
    const [kind, mime, ext] = type;
    if (requiredKind && kind !== requiredKind) throw new HttpError(400, `Choose ${requiredKind === "image" ? "an image" : "a video"} to replace this file.`);
    if (kind === "image" && file.size > config.maxImageBytes) throw new HttpError(400, "Images can be at most 15 MB.");
    const filename = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
    await fs.rename(file.path, path.join(config.uploadDir, filename));
    return { filename, kind, mime, size: file.size };
  } catch (err) {
    await fs.rm(file.path, { force: true });
    throw err;
  }
}

// Where a file is used. With no id, returns usage for every file at once.
async function usage() {
  const [sections, pages, locations, posts, settings] = await Promise.all([
    Section.find().lean(), Page.find().lean(), Location.find().lean(), Post.find().lean(), Setting.find().lean(),
  ]);
  const map = new Map();
  const scan = (value, where) => {
    for (const id of new Set(JSON.stringify(value || "").match(/(?<=")[0-9a-f]{24}(?=")/g) || [])) {
      if (!map.has(id)) map.set(id, new Set());
      map.get(id).add(where);
    }
  };
  for (const s of sections) scan([s.draft, s.published], `Section: ${s.name}`);
  for (const p of pages) scan(p.seo, `SEO: ${p.name}`);
  for (const l of locations) scan([l.image], `Location: ${l.name.en}`);
  for (const p of posts) scan([p.image], `Post: ${p.title.en}`);
  for (const s of settings) scan(s.value, "Website settings");
  return (id) => [...(map.get(String(id)) || [])];
}

// Refuses ids that are missing from the library or are the wrong kind.
async function requireMedia(refs) {
  if (!refs.length) return;
  const found = new Map((await Media.find({ _id: { $in: refs.map((r) => r.id) } }).lean()).map((m) => [String(m._id), m.kind]));
  for (const r of refs) {
    if (found.get(r.id) !== r.kind) throw new HttpError(400, `${r.label}: the chosen ${r.kind} is no longer in the media library.`);
  }
}

module.exports = { accept, removeFile, usage, requireMedia, sniff };
