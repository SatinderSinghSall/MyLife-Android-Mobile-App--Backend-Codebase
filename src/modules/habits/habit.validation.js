import { z } from "zod";

const dateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date.");

export const createHabitLogSchema = z
  .object({
    date: dateKey,
    completedCount: z.number().int().positive().optional(),
    note: z.string().max(500).optional(),
  })
  .strict();

export const updateHabitLogSchema = z
  .object({
    completedCount: z.number().int().positive(),
    note: z.string().max(500).optional(),
  })
  .strict();

export const habitHistoryQuerySchema = z.object({
  from: dateKey.optional(),
  to: dateKey.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
