const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const config = require("./config");
const { HttpError } = require("./cms/validate");
const { requireSameOrigin } = require("./middleware/auth");

const app = express();
app.set("trust proxy", config.trustProxy);
app.set("query parser", "simple");

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:"],
      mediaSrc: ["'self'", "blob:"],
      frameSrc: ["'self'", "https://www.google.com"],
      frameAncestors: ["'self'"],
      upgradeInsecureRequests: config.isProd ? [] : null,
    },
  },
}));

app.use("/uploads", express.static(config.uploadDir, {
  dotfiles: "ignore", index: false, immutable: true, maxAge: "1y", fallthrough: false,
}));

const noStore = (req, res, next) => { res.set("Cache-Control", "no-store"); next(); };
app.use("/api", express.json({ limit: "1mb" }), cookieParser(), requireSameOrigin);
app.use("/api/auth", noStore, require("./router/auth").router);
app.use("/api/admin", noStore, require("./router/admin"));
app.use("/api", require("./router/public"));
app.use("/api", (req, res, next) => next(new HttpError(404, "Not found.")));
app.use(require("./router/site"));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const known = err instanceof HttpError;
  const status = err.status || err.statusCode || 500;
  if (status >= 500 && !known) console.error(`${req.method} ${req.path}:`, err);
  let message = "Something went wrong. Please try again.";
  if (known) message = err.message;
  else if (status === 404) message = "Not found.";
  else if (status < 500) message = "The request could not be read.";
  res.status(status).json({ message, ...(known && err.fields && { fields: err.fields }) });
});

module.exports = app;
