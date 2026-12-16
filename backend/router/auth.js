const express = require("express");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const { User, Session } = require("../models");
const { HttpError } = require("../cms/validate");
const { record } = require("../lib/audit");
const { wrap, startSession, endSession, requireAuth } = require("../middleware/auth");

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;
const ROUNDS = 12;
// Compared against when the account does not exist, so timing does not reveal it.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", ROUNDS);

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait 15 minutes and try again." },
});

const publicUser = (u) => ({
  id: String(u._id), name: u.name, email: u.email, role: u.role,
  permissions: u.permissions, mustChangePassword: u.mustChangePassword,
});

function checkPassword(password, user) {
  if (typeof password !== "string" || password.length < 12) throw new HttpError(400, "Use at least 12 characters.", { newPassword: "Use at least 12 characters." });
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) throw new HttpError(400, "This password is too long.", { newPassword: "This password is too long." });
  if (user && password.toLowerCase().includes(user.email.split("@")[0].toLowerCase())) {
    throw new HttpError(400, "Do not use your email name in the password.", { newPassword: "Do not use your email name in the password." });
  }
}

const router = express.Router();

router.post("/login", loginLimiter, wrap(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") throw new HttpError(400, "Enter your email and password.");
  const address = email.trim().toLowerCase().slice(0, 254);
  const user = await User.findOne({ email: address }).select("+passwordHash");
  const locked = user?.lockedUntil > new Date();
  const matches = await bcrypt.compare(password.slice(0, 200), user?.passwordHash || DUMMY_HASH);

  if (!user || !user.active || locked || !matches) {
    if (user && !locked) {
      // Counted in one step, so parallel guesses cannot slip past the limit.
      const updated = await User.findByIdAndUpdate(user._id, { $inc: { failedLogins: 1 } }, { returnDocument: "after" });
      if (updated.failedLogins >= MAX_FAILURES) {
        await User.updateOne({ _id: user._id }, { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });
      }
    }
    await record(req, {
      action: "login_failed", entity: "session", entityId: user?._id, label: address,
      actor: user || { name: "Unknown", email: address },
    });
    throw new HttpError(401, "The email or password is wrong, or the account is temporarily locked.");
  }

  user.failedLogins = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(req, res, user);
  await record(req, { action: "login", entity: "session", entityId: user._id, label: user.email, actor: user });
  res.json({ user: publicUser(user) });
}));

router.post("/logout", requireAuth, wrap(async (req, res) => {
  await endSession(req, res);
  await record(req, { action: "logout", entity: "session", entityId: req.user._id, label: req.user.email });
  res.json({ ok: true });
}));

router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

router.post("/password", loginLimiter, requireAuth, wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, "Your current password is wrong.", { currentPassword: "Your current password is wrong." });
  }
  checkPassword(newPassword, user);
  if (newPassword === currentPassword) throw new HttpError(400, "Choose a different password.", { newPassword: "Choose a different password." });
  user.passwordHash = await bcrypt.hash(newPassword, ROUNDS);
  user.mustChangePassword = false;
  await user.save();
  await Session.deleteMany({ user: user._id, _id: { $ne: req.sessionId } });
  await record(req, { action: "password_change", entity: "user", entityId: user._id, label: user.email });
  res.json({ user: publicUser(user) });
}));

module.exports = { router, ROUNDS };
