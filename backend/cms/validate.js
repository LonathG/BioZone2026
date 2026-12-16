const { isValidObjectId } = require("mongoose");

class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const EMAIL = /^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/;
const isEmail = (v) => typeof v === "string" && v.length <= 254 && EMAIL.test(v);

// Relative paths, section anchors, and web, email or phone links. Anything else,
// including javascript: links, is refused.
function isSafeUrl(value) {
  if (/[\u0000-\u0020\\]/.test(value)) return false;
  if (/^#[\w-]*$/.test(value)) return true;
  if (/^\/(?!\/)/.test(value)) return true;
  try {
    return ["http:", "https:", "mailto:", "tel:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function mapUrl(value) {
  const embedded = value.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  const url = (embedded ? embedded[1] : value).replace(/&amp;/g, "&").trim();
  return /^https:\/\/www\.google\.com\/maps\/embed\?/.test(url) ? url : null;
}

const str = (v) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim() : "");

function isRealDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

function cleanField(f, raw, path, errors) {
  const fail = (message) => { errors[path] = message; };
  const missing = `${f.label} is required.`;

  switch (f.type) {
    case "text":
    case "textarea": {
      const max = f.max || (f.type === "text" ? 400 : 5000);
      const out = { en: str(raw?.en), si: str(raw?.si) };
      if (f.required && !out.en) errors[`${path}.en`] = `${f.label} is required in English.`;
      for (const l of ["en", "si"]) if (out[l].length > max) errors[`${path}.${l}`] = `${f.label} can have at most ${max} characters.`;
      return out;
    }
    case "string": {
      let v = str(raw);
      const max = f.max || 400;
      if (!v) { if (f.required) fail(missing); return ""; }
      if (v.length > max && f.format !== "map") fail(`${f.label} can have at most ${max} characters.`);
      if (f.format === "email" && !isEmail(v)) fail("Enter a valid email address.");
      if (f.format === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) fail("Enter a valid time.");
      if (f.format === "date" && !isRealDate(v)) fail("Enter a valid date.");
      if (f.format === "map") {
        const url = mapUrl(v);
        if (!url || url.length > max) fail("Paste the embed code or embed link from Google Maps.");
        else v = url;
      }
      return v;
    }
    case "url": {
      const v = str(raw);
      if (!v) { if (f.required) fail(missing); return ""; }
      if (v.length > 2000 || !isSafeUrl(v)) fail("Enter a full link starting with https://, a page such as /gallery, or a section such as #faq.");
      return v;
    }
    case "image":
    case "video": {
      const v = str(raw);
      if (!v) { if (f.required) fail(missing); return ""; }
      if (!isValidObjectId(v)) fail(`Choose the ${f.type} from the media library.`);
      return v;
    }
    case "number": {
      if (raw === "" || raw === null || raw === undefined) return f.default ?? 0;
      const v = Number(raw);
      if (!Number.isFinite(v)) { fail("Enter a number."); return f.default ?? 0; }
      if ((f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max)) fail(`Enter a number from ${f.min} to ${f.max}.`);
      return Math.round(v);
    }
    case "boolean":
      return raw === undefined ? Boolean(f.default) : raw === true;
    case "select": {
      const v = raw === undefined ? f.default ?? "" : raw;
      if (!f.options.some((o) => o.value === v)) { fail(`Choose an option for ${f.label}.`); return f.default ?? ""; }
      return v;
    }
    case "list": {
      const items = Array.isArray(raw) ? raw : [];
      if (f.min && items.length < f.min) fail(f.min === f.max ? `${f.label}: exactly ${f.min} are needed.` : `${f.label}: at least ${f.min} needed.`);
      if (f.max && items.length > f.max) { fail(`${f.label}: at most ${f.max} allowed.`); return items.slice(0, 0); }
      return items.map((item, i) => cleanFields(f.fields, item, `${path}.${i}.`, errors));
    }
    default:
      throw new Error(`Unknown field type ${f.type}`);
  }
}

function cleanFields(fields, data, prefix, errors) {
  const out = {};
  for (const f of fields) out[f.key] = cleanField(f, data?.[f.key], prefix + f.key, errors);
  return out;
}

// Returns only known fields, or throws a 400 that names each wrong one.
function validate(fields, data) {
  const errors = {};
  const out = cleanFields(fields, data && typeof data === "object" ? data : {}, "", errors);
  const keys = Object.keys(errors);
  if (keys.length) throw new HttpError(400, keys.length === 1 ? errors[keys[0]] : "Some fields need your attention.", errors);
  return out;
}

// Every media id used in a value, with its expected kind.
function mediaIds(fields, data, out = []) {
  for (const f of fields) {
    const v = data?.[f.key];
    if (!v) continue;
    if (f.type === "image" || f.type === "video") out.push({ id: String(v), kind: f.type, label: f.label });
    if (f.type === "list") v.forEach((item) => mediaIds(f.fields, item, out));
  }
  return out;
}

module.exports = { HttpError, validate, mediaIds, isEmail, isSafeUrl };
