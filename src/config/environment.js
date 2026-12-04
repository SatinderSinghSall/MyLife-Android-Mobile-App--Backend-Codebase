import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  // Application
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  API_PREFIX: z.string().default("/api/v1"),

  // Database
  MONGODB_URI: z.string().min(1),

  // JWT Authentication
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),

  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  // Email / SMTP
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),

  SMTP_SECURE: z
    .string()
    .default("false")
    .transform((value) => value === "true"),

  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  EMAIL_FROM_NAME: z.string().default("MyLife"),
  EMAIL_FROM_ADDRESS: z.string().optional(),

  // OTP Authentication
  OTP_LENGTH: z.coerce.number().int().min(6).max(8).default(6),

  OTP_EXPIRY_MINUTES: z.coerce.number().int().positive().default(5),

  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),

  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),

  // Secret used to securely hash OTP values
  OTP_PEPPER: z.string().min(32),

  // Password Security
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12),

  // CORS
  CORS_ORIGINS: z.string().default(""),

  // Logging
  LOG_LEVEL: z.string().default("debug"),
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "Environment configuration error:",
    result.error.flatten().fieldErrors,
  );

  process.exit(1);
}

export const env = result.data;
