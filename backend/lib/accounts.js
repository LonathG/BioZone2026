const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { User } = require("../models");
const { isEmail } = require("../cms/validate");
const { CONTENT_ADMIN_DEFAULTS } = require("../cms/schema");

async function createAdmin({ name, email, role }) {
  if (!["super_admin", "content_admin"].includes(role)) throw new Error("The role must be super_admin or content_admin.");
  if (!isEmail(email)) throw new Error("Enter a valid email address.");
  if (!name) throw new Error("Enter a name.");
  if (await User.exists({ email: email.toLowerCase() })) throw new Error("An account with this email already exists.");
  const password = crypto.randomBytes(12).toString("base64url");
  await User.create({
    name, email, role,
    permissions: role === "content_admin" ? CONTENT_ADMIN_DEFAULTS : [],
    passwordHash: await bcrypt.hash(password, 12),
  });
  return password;
}

module.exports = { createAdmin };
