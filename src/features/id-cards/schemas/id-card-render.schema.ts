import { z } from "zod";
import {
  brandingSettingsSchema,
} from "../../settings/schemas/branding-settings.schema";

export const idCardRenderRequestSchema = z
  .object({
    cardId: z.uuid(),
  })
  .strict();

const passportDataUrlSchema = z
  .string()
  .max(2_000_000)
  .regex(
    /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/
  );

const qrCodeDataUrlSchema = z
  .string()
  .max(500_000)
  .regex(
    /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/
  );

export const idCardRenderDataSchema = z
  .object({
    cardId: z.uuid(),

    cardNumber: z.string().min(5).max(80),

    participantId: z.uuid(),

    registrationId: z.string().min(1).max(100),

    participantName: z.string().min(1).max(300),

    schoolName: z.string().min(1).max(300),

    stateName: z.string().min(1).max(100),

    sports: z
      .array(z.string().min(1).max(200))
      .min(1)
      .max(100),

    editionName: z.string().min(1).max(200),

    editionYear: z.number().int().min(2000).max(9998),

    branding: brandingSettingsSchema.optional(),

    passportDataUrl: passportDataUrlSchema,

    qrCodeDataUrl: qrCodeDataUrlSchema,

    version: z.number().int().positive(),

    issuedAt: z.iso.datetime({
      offset: true,
    }),

    expiresAt: z.iso.datetime({
      offset: true,
    }),

    status: z.literal("ACTIVE"),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      Date.parse(value.expiresAt) <=
      Date.parse(value.issuedAt)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Invalid card validity period.",
      });
    }
  });