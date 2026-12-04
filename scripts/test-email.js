import "dotenv/config";

import { verifyEmailConnection } from "../src/services/email/email.transport.js";

try {
  await verifyEmailConnection();

  console.log("Gmail SMTP connection successful!");

  process.exit(0);
} catch (error) {
  console.error("Gmail SMTP connection failed:", error.message);

  process.exit(1);
}
