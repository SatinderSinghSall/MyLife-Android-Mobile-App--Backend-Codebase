import { z } from "zod";

const currentYear = new Date().getUTCFullYear();

export const analyticsQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  year: z.coerce
    .number()
    .int()
    .min(2000)
    .max(currentYear + 10)
    .optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  timezone: z.string().max(100).default("Asia/Kolkata"),
  type: z.enum(["income", "expense"]).optional(),
});

export const monthlyAnalyticsQuerySchema = z.object({
  year: z.coerce
    .number()
    .int()
    .min(2000)
    .max(currentYear + 10)
    .optional(),
  timezone: z.string().max(100).default("Asia/Kolkata"),
});

export const trendQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timezone: z.string().max(100).default("Asia/Kolkata"),
  type: z.enum(["income", "expense"]).optional(),
});
