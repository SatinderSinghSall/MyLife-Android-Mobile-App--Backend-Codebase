import { z } from "zod";

export const documentMetadataSchema = z
  .object({
    category: z.string().trim().min(1).max(60).optional(),
    description: z.string().trim().max(1000).optional(),
  })
  .strict();
