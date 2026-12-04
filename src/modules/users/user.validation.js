import { z } from "zod";

const validTimezone = (timezone) => {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    profileImage: z.string().url().max(500).nullable().optional(),
  })
  .strict();

export const settingsUpdateSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"]).optional(),
    timezone: z
      .string()
      .min(1)
      .max(100)
      .refine(validTimezone, "Invalid timezone.")
      .optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/, "Currency must be a three-letter uppercase code.")
      .optional(),
    dateFormat: z.enum(["dd-MM-yyyy", "MM-dd-yyyy", "yyyy-MM-dd"]).optional(),
    notifications: z.boolean().optional(),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from the current password.",
    path: ["newPassword"],
  });

export const deleteAccountSchema = z
  .object({
    password: z.string().min(1).max(128),
  })
  .strict();
