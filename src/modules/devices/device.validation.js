import { z } from "zod";

const deviceFields = {
  deviceId: z.string().trim().min(1).max(150),
  deviceName: z.string().trim().min(1).max(120).optional(),
  manufacturer: z.string().trim().max(100).optional(),
  model: z.string().trim().max(120).optional(),
  platform: z.enum(["android", "ios", "web"]).optional(),
  osVersion: z.string().trim().max(50).optional(),
  appVersion: z.string().trim().max(50).optional(),
};

export const deviceRegisterSchema = z
  .object(deviceFields)
  .strict()
  .refine((data) => !data.platform || data.platform === "android", {
    message: "Only Android devices can be registered.",
    path: ["platform"],
  });

export const deviceUpdateSchema = z
  .object({
    deviceName: deviceFields.deviceName,
    manufacturer: deviceFields.manufacturer,
    model: deviceFields.model,
    osVersion: deviceFields.osVersion,
    appVersion: deviceFields.appVersion,
    isActive: z.boolean().optional(),
  })
  .strict();
