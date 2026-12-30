import { z } from "zod";

import {
  BRANDING_ASSET_LIMITS,
} from "../types/branding-assets.types";

export const brandingAssetTypeSchema = z.enum([
  "LOGO",
  "REGISTRATION_FORM",
]);

const uuidPattern =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

export const logoPathSchema = z
  .string()
  .regex(
    new RegExp(`^logos/${uuidPattern}\\.png$`)
  );

export const registrationFormPathSchema = z
  .string()
  .regex(
    new RegExp(
      `^registration-forms/${uuidPattern}\\.pdf$`
    )
  );

export const brandingAssetsSchema = z
  .object({
    logoPath: logoPathSchema.nullable(),

    registrationFormPath:
      registrationFormPathSchema.nullable(),
  })
  .strict();

export const brandingAssetsRecordSchema = z
  .object({
    key: z.literal("branding_assets"),
    settings: brandingAssetsSchema,
    version: z.number().int().positive(),
    updatedAt: z.iso.datetime({ offset: true }),
    canManage: z.boolean(),
  })
  .strict();

export const brandingAssetUploadSchema = z
  .object({
    requestId: z.uuid(),

    expectedVersion: z.number().int().positive(),

    assetType: brandingAssetTypeSchema,

    file: z.instanceof(File),
  })
  .strict()
  .superRefine((value, context) => {
    const limits =
      BRANDING_ASSET_LIMITS[value.assetType];

    if (
      value.file.size === 0 ||
      value.file.size > limits.maxBytes
    ) {
      context.addIssue({
        code: "custom",
        path: ["file"],
        message: "Invalid asset file size.",
      });
    }

    if (
      value.file.type !== limits.contentType
    ) {
      context.addIssue({
        code: "custom",
        path: ["file"],
        message: "Unsupported asset file type.",
      });
    }
  });