require("dotenv").config({ quiet: true });
const path = require("path");

const env = process.env;
const isProd = env.NODE_ENV === "production";

module.exports = {
  isProd,
  port: Number(env.PORT) || 3080,
  host: env.HOST || "127.0.0.1",
  mongoUrl: env.mongodbURL || env.MONGODB_URL,
  siteUrl: (env.SITE_URL || "https://charithamunasinghe.lk").replace(/\/+$/, ""),
  // Extra origins allowed to send changes, besides the site's own host.
  allowedOrigins: (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
  uploadDir: path.resolve(__dirname, env.UPLOAD_DIR || "uploads"),
  backupDir: path.resolve(__dirname, env.BACKUP_DIR || "backups"),
  frontendDist: path.resolve(__dirname, env.FRONTEND_DIST || "../frontend/dist"),
  // Number of reverse proxies in front of the app (nginx = 1). Needed for correct client IPs.
  trustProxy: Number(env.TRUST_PROXY ?? (isProd ? 1 : 0)),
  smtp: {
    host: env.SMTP_HOST || "smtp.gmail.com",
    port: Number(env.SMTP_PORT) || 465,
    user: env.SMTP_USER || "",
    pass: env.SMTP_PASS || "",
  },
  maxImageBytes: 15 * 1024 * 1024,
  maxVideoBytes: 100 * 1024 * 1024,
};
