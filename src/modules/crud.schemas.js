import { z } from "zod";

const title = z.string().trim().min(1).max(150);
const description = z.string().max(5000).optional();
const tags = z.array(z.string().trim().max(40)).max(30).optional();
const date = z.coerce.date();
const color = z.string().max(30).optional();

const makeUpdateSchema = (schema) => schema.partial().strict();

export const taskCreateSchema = z
  .object({
    title,
    description,
    status: z
      .enum(["todo", "in_progress", "completed", "cancelled"])
      .optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
    dueDate: date.nullable().optional(),
    reminderAt: date.nullable().optional(),
    tags,
  })
  .strict();

export const taskUpdateSchema = makeUpdateSchema(taskCreateSchema);

export const reminderCreateSchema = z
  .object({
    title,
    description: z.string().max(2000).optional(),
    remindAt: date,
    timezone: z.string().max(100).optional(),
    repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]).optional(),
    linkedEntityType: z.enum(["task", "event", "goal"]).nullable().optional(),
    linkedEntityId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .nullable()
      .optional(),
  })
  .strict();

export const reminderUpdateSchema = makeUpdateSchema(reminderCreateSchema);

const eventBaseSchema = z.object({
  title,
  description,
  startAt: date,
  endAt: date,
  allDay: z.boolean().optional(),
  timezone: z.string().max(100).optional(),
  location: z.string().max(300).optional(),
  color,
  repeat: z.enum(["none", "daily", "weekly", "monthly", "yearly"]).optional(),
  reminders: z
    .array(
      z
        .object({
          minutesBefore: z.number().int().min(0).max(525600),
        })
        .strict(),
    )
    .max(10)
    .optional(),
});

export const eventCreateSchema = eventBaseSchema
  .strict()
  .refine((data) => data.endAt >= data.startAt, {
    message: "Event end must be after its start.",
    path: ["endAt"],
  });

export const eventUpdateSchema = eventBaseSchema.partial().strict();

export const categoryCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    type: z.enum(["expense", "income"]),
    icon: z.string().max(60).optional(),
    color,
  })
  .strict();

export const categoryUpdateSchema = makeUpdateSchema(categoryCreateSchema);

export const transactionCreateSchema = z
  .object({
    type: z.enum(["income", "expense"]),
    title: z.string().max(150).optional(),
    amountPaise: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    categoryId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .nullable()
      .optional(),
    date,
    paymentMethod: z
      .enum(["cash", "upi", "card", "bank_transfer", "wallet", "other"])
      .optional(),
    note: z.string().max(2000).optional(),
    tags,
  })
  .strict();

export const transactionUpdateSchema = makeUpdateSchema(
  transactionCreateSchema,
);

export const noteCreateSchema = z
  .object({
    title: z.string().max(200).optional(),
    content: z.string().max(50000).optional(),
    color,
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    tags,
  })
  .strict();

export const noteUpdateSchema = makeUpdateSchema(noteCreateSchema);

export const journalCreateSchema = z
  .object({
    title: z.string().max(200).optional(),
    content: z.string().min(1).max(50000),
    entryDate: date,
    mood: z
      .enum([
        "happy",
        "excited",
        "calm",
        "neutral",
        "sad",
        "stressed",
        "angry",
        "grateful",
      ])
      .optional(),
    tags,
  })
  .strict();

export const journalUpdateSchema = makeUpdateSchema(journalCreateSchema);

export const goalCreateSchema = z
  .object({
    title,
    description,
    category: z.string().max(60).optional(),
    status: z.enum(["active", "completed", "paused", "cancelled"]).optional(),
    startDate: date.optional(),
    targetDate: date.nullable().optional(),
    progress: z.number().min(0).max(100).optional(),
    milestones: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(150),
            targetDate: date.nullable().optional(),
          })
          .strict(),
      )
      .max(100)
      .optional(),
  })
  .strict();

export const goalUpdateSchema = makeUpdateSchema(goalCreateSchema);

export const habitCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().max(2000).optional(),
    frequency: z.enum(["daily", "weekly", "custom"]).optional(),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    targetCount: z.number().int().positive().max(100).optional(),
    startDate: date.optional(),
    color,
  })
  .strict();

export const habitUpdateSchema = makeUpdateSchema(habitCreateSchema);
