import { z } from "zod";

const environmentSchema = z.enum(["development", "staging", "production"]);

// Keys are machine-readable identifiers: lowercase, hyphenated, no spaces.
const keySchema = z
  .string()
  .min(3, "key must be at least 3 characters")
  .max(64, "key must be at most 64 characters")
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "key must be lowercase, alphanumeric, and hyphen-separated (e.g. new-checkout-flow)",
  );

export const createFlagSchema = z.object({
  key: keySchema,
  name: z.string().min(1, "name is required").max(120),
  description: z.string().max(500).default(""),
  environment: environmentSchema,
  enabled: z.boolean().default(false),
  serviceId: z.string().nullable().default(null),
  owner: z.string().min(1, "owner is required").max(80),
  updatedBy: z.string().min(1).max(80).default("unknown"),
});

export const updateFlagSchema = z
  .object({
    name: z.string().min(1).max(120),
    description: z.string().max(500),
    environment: environmentSchema,
    enabled: z.boolean(),
    owner: z.string().min(1).max(80),
    updatedBy: z.string().min(1).max(80),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "at least one field must be provided",
  });

export const listFlagsQuerySchema = z.object({
  service: z.string().optional(),
  environment: environmentSchema.optional(),
});

export type CreateFlagInput = z.infer<typeof createFlagSchema>;
export type UpdateFlagInput = z.infer<typeof updateFlagSchema>;
