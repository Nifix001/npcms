import { z } from "zod";

export const brandingColorSchema = z
  .string()
  .regex(
    /^#[0-7][0-9A-F][0-7][0-9A-F][0-7][0-9A-F]$/,
    "Choose a dark hexadecimal colour."
  );

export const brandingSettingsSchema = z
  .object({
    primaryColor: brandingColorSchema,

    secondaryColor: brandingColorSchema,

    cardHeading: z
      .string()
      .min(3)
      .max(28)
      .regex(/^[A-Z0-9 .&-]+$/)
      .refine(
        (value) => value === value.trim(),
        "Remove surrounding spaces."
      ),

    cardFooter: z
      .string()
      .min(3)
      .max(50)
      .regex(/^[A-Z0-9 .&-]+$/)
      .refine(
        (value) => value === value.trim(),
        "Remove surrounding spaces."
      ),
  })
  .strict();

export const brandingSettingsRecordSchema = z
  .object({
    key: z.literal("branding"),

    settings: brandingSettingsSchema,

    version: z.number().int().positive(),

    updatedAt: z.iso.datetime({
      offset: true,
    }),

    canManage: z.boolean(),
  })
  .strict();

export const updateBrandingSettingsSchema = z
  .object({
    requestId: z.uuid(),

    expectedVersion: z
      .number()
      .int()
      .positive(),

    settings: brandingSettingsSchema,
  })
  .strict();