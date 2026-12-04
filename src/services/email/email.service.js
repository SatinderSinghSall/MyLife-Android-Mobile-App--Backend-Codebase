import { emailTransporter } from "./email.transport.js";
import { env } from "../../config/environment.js";
import { verificationEmailTemplate } from "./templates/verification.html.js";
import { passwordResetEmailTemplate } from "./templates/password-reset.html.js";

const sendEmail = async ({ to, subject, html }) => {
  if (!env.SMTP_USER || !env.SMTP_PASS || !env.EMAIL_FROM_ADDRESS) {
    throw new Error("Email SMTP configuration is incomplete.");
  }

  return emailTransporter.sendMail({
    from: {
      name: env.EMAIL_FROM_NAME,
      address: env.EMAIL_FROM_ADDRESS,
    },
    to,
    subject,
    html,
  });
};

export const sendVerificationEmail = async ({ name, email, otp }) => {
  return sendEmail({
    to: email,
    subject: "Verify your MyLife account",
    html: verificationEmailTemplate({ name, otp }),
  });
};

export const sendPasswordResetEmail = async ({ name, email, otp }) => {
  return sendEmail({
    to: email,
    subject: "Reset your MyLife password",
    html: passwordResetEmailTemplate({ name, otp }),
  });
};
