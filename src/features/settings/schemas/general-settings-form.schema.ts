import { z } from "zod";

import {
  platformNameSchema,
  platformShortNameSchema,
  organizationNameSchema,
  platformSupportEmailSchema,
  platformSupportPhoneSchema,
} from "./platform-settings.schema";

export const generalSettingsFormSchema = z
  .object({
    platformName: platformNameSchema,

    platformShortName: platformShortNameSchema,

    organizationName: organizationNameSchema,

    supportEmail: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          platformSupportEmailSchema.safeParse(value).success,
        {
          message: "Enter a valid support email address.",
        }
      ),

    supportPhone: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          platformSupportPhoneSchema.safeParse(value).success,
        {
          message:
            "Enter an international phone number, e.g. +2348012345678.",
        }
      ),

    timezone: z.literal("Africa/Lagos"),

    locale: z.literal("en-NG"),
  })
  .strict();

export type GeneralSettingsFormInput = z.input<
  typeof generalSettingsFormSchema
>;

export type GeneralSettingsFormOutput = z.output<
  typeof generalSettingsFormSchema
>;