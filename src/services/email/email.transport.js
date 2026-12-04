import nodemailer from "nodemailer";

import { env } from "../../config/environment.js";

export const emailTransporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,

  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },

  pool: true,
  maxConnections: 3,
  maxMessages: 100,
});

export const verifyEmailConnection = async () => {
  if (!env.SMTP_USER || !env.SMTP_PASS) {
    throw new Error("SMTP credentials are not configured");
  }

  await emailTransporter.verify();

  return true;
};
