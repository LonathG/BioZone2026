const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { getPublicBundle } = require("../cms/bundle");
const { validate, HttpError } = require("../cms/validate");
const { wrap } = require("../middleware/auth");
const mailer = require("../lib/mailer");

const router = express.Router();

router.get("/health", (req, res) => res.json({ ok: true }));

// Browsers keep a copy but must check it each time, so changes show at once.
router.get("/content", wrap(async (req, res) => {
  res.set("Cache-Control", "no-cache");
  res.json(await getPublicBundle());
}));

const mailLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many messages. Please try again later." },
});

async function deliver(message) {
  try {
    await mailer.send(message);
  } catch (err) {
    console.error("Email failed:", err.message);
    throw new HttpError(503, "The message could not be sent. Please try again later.");
  }
}

const emailField = { key: "email", label: "Email", type: "string", required: true, format: "email", max: 254 };
const oneLine = (s) => s.replace(/\s+/g, " ");

router.post("/contact", mailLimiter, wrap(async (req, res) => {
  const m = validate([
    { key: "name", label: "Name", type: "string", required: true, max: 100 },
    emailField,
    { key: "subject", label: "Subject", type: "string", required: true, max: 200 },
    { key: "message", label: "Message", type: "string", required: true, max: 5000 },
  ], req.body);
  await deliver({ subject: oneLine(m.subject), replyTo: m.email, text: `Name: ${oneLine(m.name)}\nEmail: ${m.email}\nMessage: ${m.message}` });
  res.json({ ok: true });
}));

router.post("/newsletter", mailLimiter, wrap(async (req, res) => {
  const { email } = validate([emailField], req.body);
  await deliver({ subject: "Subscription for BioZone", replyTo: email, text: `${email} subscribed to BioZone news.` });
  res.json({ ok: true });
}));

module.exports = router;
