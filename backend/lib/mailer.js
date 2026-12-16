const nodemailer = require("nodemailer");
const config = require("../config");
const { Setting } = require("../models");
const { HttpError } = require("../cms/validate");

const isConfigured = () => Boolean(config.smtp.user && config.smtp.pass);
let transport;

async function send({ subject, text, replyTo }) {
  if (!isConfigured()) throw new HttpError(503, "Email is not set up on the server.");
  const system = await Setting.findOne({ key: "system" }).lean();
  transport ||= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  // The recipient is never taken from the request, so this cannot relay spam.
  await transport.sendMail({ from: config.smtp.user, to: system.value.contactRecipient, replyTo, subject, text });
}

module.exports = { send, isConfigured };
