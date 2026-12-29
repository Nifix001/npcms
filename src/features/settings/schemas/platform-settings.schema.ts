import { z } from "zod";

import {

  PLATFORM_SETTINGS_LIMITS,

  PLATFORM_TIMEZONES,

  PLATFORM_LOCALES,

} from "../constants/platform-settings.constants";


const noControlCharacters = /^[^\u0000-\u001F\u007F]*$/;


export const platformNameSchema = z.string()

  .trim()

  .min(
    PLATFORM_SETTINGS_LIMITS.PLATFORM_NAME_MIN,
    "Platform name is too short."
  )

  .max(
    PLATFORM_SETTINGS_LIMITS.PLATFORM_NAME_MAX,
    "Platform name is too long."
  )

  .regex(
    noControlCharacters,
    "Platform name contains invalid characters."
  );


export const platformShortNameSchema = z.string()

  .trim()

  .toUpperCase()

  .regex(

    /^[A-Z0-9]{2,20}$/,

    "Use between 2 and 20 uppercase letters or numbers."

  );


export const organizationNameSchema = z.string()

  .trim()

  .min(
    PLATFORM_SETTINGS_LIMITS.ORGANIZATION_NAME_MIN,
    "Organization name is too short."
  )

  .max(
    PLATFORM_SETTINGS_LIMITS.ORGANIZATION_NAME_MAX,
    "Organization name is too long."
  )

  .regex(
    noControlCharacters,
    "Organization name contains invalid characters."
  );


export const platformSupportEmailSchema = z.string()

  .trim()

  .max(
    PLATFORM_SETTINGS_LIMITS.EMAIL_MAX
  )

  .pipe(
    z.email()
  )

  .nullable();


export const platformSupportPhoneSchema = z.string()

  .trim()

  .regex(

    /^\+[1-9][0-9]{7,14}$/,

    "Enter a valid international phone number."

  )

  .nullable();


export const platformSettingsVersionSchema = z.number()

  .int()

  .positive()

  .max(
    PLATFORM_SETTINGS_LIMITS.MAX_VERSION
  );


export const generalPlatformSettingsSchema = z.object({

  platformName:
    platformNameSchema,

  platformShortName:
    platformShortNameSchema,

  organizationName:
    organizationNameSchema,

  supportEmail:
    platformSupportEmailSchema,

  supportPhone:
    platformSupportPhoneSchema,

  timezone:
    z.enum(PLATFORM_TIMEZONES),

  locale:
    z.enum(PLATFORM_LOCALES),

}).strict();


export const generalPlatformSettingsRecordSchema = z.object({

  key:
    z.literal("general"),

  settings:
    generalPlatformSettingsSchema,

  version:
    platformSettingsVersionSchema,

  updatedAt:
    z.iso.datetime({
      offset: true,
    }),

  canManage:
    z.boolean(),

}).strict();


export const updateGeneralPlatformSettingsSchema = z.object({

  requestId:
    z.uuid(),

  expectedVersion:
    platformSettingsVersionSchema,

  settings:
    generalPlatformSettingsSchema,

}).strict();


export const updateGeneralPlatformSettingsResultSchema =

  generalPlatformSettingsRecordSchema.extend({

    changed:
      z.boolean(),

    reused:
      z.boolean(),

    appliedVersion:
      platformSettingsVersionSchema,

    historyId:
      z.uuid().nullable(),

  }).superRefine((value, context) => {

    if (
      value.changed &&
      value.historyId === null
    ) {

      context.addIssue({

        code: "custom",

        path: ["historyId"],

        message:
          "A changed settings record must have a history identifier.",

      });

    }

    if (
      !value.changed &&
      value.historyId !== null
    ) {

      context.addIssue({

        code: "custom",

        path: ["historyId"],

        message:
          "An unchanged settings record cannot have a history identifier.",

      });

    }

    if (
      value.reused &&
      !value.changed
    ) {

      context.addIssue({

        code: "custom",

        path: ["reused"],

        message:
          "Only previously applied updates can be reused.",

      });

    }

    if (
      value.appliedVersion > value.version
    ) {

      context.addIssue({

        code: "custom",

        path: ["appliedVersion"],

        message:
          "Applied version cannot exceed the current version.",

      });

    }

  });


export type GeneralPlatformSettingsFormData = z.infer<
  typeof generalPlatformSettingsSchema
>;


export type UpdateGeneralPlatformSettingsFormData = z.infer<
  typeof updateGeneralPlatformSettingsSchema
>;