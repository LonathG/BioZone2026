const { AuditLog } = require("../models");

const IGNORED = new Set(["_id", "id", "__v", "createdAt", "updatedAt", "rev", "history", "passwordHash"]);
const show = (v) => {
  if (v === undefined || v === null) return "";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 300 ? `${s.slice(0, 300)}…` : s;
};

// Lists the individual fields that differ, for example "title.en".
function diff(before, after, path = "", out = []) {
  const isObject = (v) => v && typeof v === "object" && !(v instanceof Date) && !v._bsontype;
  if (isObject(before) && isObject(after)) {
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (!IGNORED.has(key)) diff(before[key], after[key], path ? `${path}.${key}` : key, out);
    }
  } else if (JSON.stringify(before ?? "") !== JSON.stringify(after ?? "")) {
    out.push({ field: path, before: show(before), after: show(after) });
  }
  return out;
}

const plain = (doc) => JSON.parse(JSON.stringify(doc || {}));

async function record(req, { action, entity, entityId, label, before, after, changes, actor = req.user }) {
  await AuditLog.create({
    actor: actor?._id,
    actorName: actor?.name || "Unknown",
    actorEmail: actor?.email,
    actorRole: actor?.role,
    action,
    entity,
    entityId: entityId ? String(entityId) : undefined,
    label: label ? String(label).slice(0, 200) : undefined,
    changes: (changes || (before && after ? diff(plain(before), plain(after)) : [])).slice(0, 50),
    ip: req.ip,
  });
}

module.exports = { record, diff };
