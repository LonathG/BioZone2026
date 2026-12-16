const crypto = require("crypto");
const config = require("../config");
const { Session, User, Setting } = require("../models");
const { HttpError } = require("../cms/validate");

const COOKIE = config.isProd ? "__Host-bz_session" : "bz_session";
const cookieOptions = { httpOnly: true, secure: config.isProd, sameSite: "strict", path: "/" };
const hash = (token) => crypto.createHash("sha256").update(token).digest("hex");
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function dropSession(req) {
  const token = req.cookies[COOKIE];
  if (token) await Session.deleteOne({ tokenHash: hash(String(token)) });
}

// Replaces any session this browser already had.
async function startSession(req, res, user) {
  await dropSession(req);
  const system = await Setting.findOne({ key: "system" }).lean();
  const maxAge = (system?.value?.sessionHours || 12) * 3_600_000;
  const token = crypto.randomBytes(32).toString("base64url");
  await Session.create({ tokenHash: hash(token), user: user._id, expiresAt: new Date(Date.now() + maxAge) });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge });
}

async function endSession(req, res) {
  await dropSession(req);
  res.clearCookie(COOKIE, cookieOptions);
}

// Role and permissions are read from the database on each request, so a change
// or a deactivation applies at once.
const requireAuth = wrap(async (req, res, next) => {
  const token = req.cookies[COOKIE];
  const session = token && (await Session.findOne({ tokenHash: hash(String(token)), expiresAt: { $gt: new Date() } }));
  const user = session && (await User.findOne({ _id: session.user, active: true }));
  if (!user) throw new HttpError(401, "Please sign in.");
  req.user = user;
  req.sessionId = session._id;
  next();
});

const requirePasswordChanged = (req, res, next) =>
  next(req.user.mustChangePassword ? new HttpError(403, "Choose a new password before continuing.") : undefined);

const can = (user, permission) => user.role === "super_admin" || user.permissions.includes(permission);

const requirePermission = (...permissions) => (req, res, next) =>
  next(permissions.every((p) => can(req.user, p)) ? undefined : new HttpError(403, "Your account does not have permission to do this."));

const requireSuperAdmin = (req, res, next) =>
  next(req.user.role === "super_admin" ? undefined : new HttpError(403, "Only a Super Admin can do this."));

// Second line of defence after the SameSite cookie: changes must come from this site.
function requireSameOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  let host = null;
  try { host = origin && new URL(origin).host; } catch { /* stays null */ }
  if (host && (host === req.get("host") || config.allowedOrigins.includes(origin))) return next();
  next(new HttpError(403, "This request did not come from the website."));
}

module.exports = {
  wrap, startSession, endSession, requireAuth, requirePasswordChanged, requirePermission, requireSuperAdmin, requireSameOrigin, can,
};
