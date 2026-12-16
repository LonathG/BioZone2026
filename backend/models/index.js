const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const localized = { en: { type: String, default: "" }, si: { type: String, default: "" } };
const opts = (collection) => ({ timestamps: true, collection, minimize: false });

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["super_admin", "content_admin"], required: true },
    permissions: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
    lastLoginAt: Date,
  },
  opts("cms_users")
);

const sessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    user: { ...ref("User"), required: true, index: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  opts("cms_sessions")
);

const pageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    path: { type: String, required: true },
    name: { type: String, required: true },
    order: { type: Number, default: 0 },
    seo: { type: Schema.Types.Mixed, default: {} },
  },
  opts("cms_pages")
);

const sectionSchema = new Schema(
  {
    page: { type: String, required: true, index: true },
    key: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    name: { type: String, required: true },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
    draft: { type: Schema.Types.Mixed, default: {} },
    published: { type: Schema.Types.Mixed, default: null },
    publishedAt: Date,
    rev: { type: Number, default: 1 },
    // Earlier published versions, newest first, so a mistake can be undone.
    history: { type: [{ content: Schema.Types.Mixed, at: Date, by: String, _id: false }], default: [] },
    updatedByName: String,
  },
  opts("cms_sections")
);

const locationSchema = new Schema(
  {
    name: localized,
    address: localized,
    mapUrl: { type: String, default: "" },
    image: { type: String, default: "" },
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  opts("cms_locations")
);

const classSchema = new Schema(
  {
    location: { ...ref("Location"), required: true, index: true },
    category: localized,
    year: { type: String, default: "" },
    medium: { type: String, enum: ["sinhala", "english"], required: true },
    day: { type: String, default: "" },
    date: { type: String, default: "" },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    description: localized,
    order: { type: Number, default: 0 },
    visible: { type: Boolean, default: true },
  },
  opts("cms_classes")
);

const postSchema = new Schema(
  {
    kind: { type: String, enum: ["announcement", "highlight"], required: true },
    title: localized,
    body: localized,
    image: { type: String, default: "" },
    showText: { type: Boolean, default: false },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishAt: Date,
    updatedByName: String,
  },
  opts("cms_posts")
);

const mediaSchema = new Schema(
  {
    filename: { type: String, required: true, unique: true },
    originalName: String,
    kind: { type: String, enum: ["image", "video"], required: true },
    mime: String,
    size: Number,
    alt: { type: String, default: "" },
    uploadedByName: String,
  },
  opts("cms_media")
);

const navItemSchema = new Schema(
  {
    menu: { type: String, enum: ["header", "footer", "features"], required: true },
    label: localized,
    url: { type: String, required: true },
    newTab: { type: Boolean, default: false },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  opts("cms_nav_items")
);

// One document per group: "site" (website settings) and "system" (Super Admin only).
const settingSchema = new Schema(
  { key: { type: String, required: true, unique: true }, value: { type: Schema.Types.Mixed, default: {} } },
  opts("cms_settings")
);

const auditSchema = new Schema(
  {
    actor: ref("User"),
    actorName: String,
    actorEmail: String,
    actorRole: String,
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true, index: true },
    entityId: String,
    label: String,
    changes: { type: [{ field: String, before: String, after: String, _id: false }], default: [] },
    ip: String,
    at: { type: Date, default: Date.now, index: -1 },
  },
  { collection: "cms_audit_log" }
);
// The log is append-only through the application.
for (const op of ["updateOne", "updateMany", "findOneAndUpdate", "deleteOne", "deleteMany", "findOneAndDelete"]) {
  auditSchema.pre(op, function () {
    throw new Error("The activity log cannot be changed.");
  });
}

module.exports = {
  User: model("User", userSchema),
  Session: model("Session", sessionSchema),
  Page: model("Page", pageSchema),
  Section: model("Section", sectionSchema),
  Location: model("Location", locationSchema),
  ClassEntry: model("ClassEntry", classSchema),
  Post: model("Post", postSchema),
  Media: model("Media", mediaSchema),
  NavItem: model("NavItem", navItemSchema),
  Setting: model("Setting", settingSchema),
  AuditLog: model("AuditLog", auditSchema),
};
