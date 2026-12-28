import { z } from "zod";

import {
  PROFILE_LIMITS,
} from "../constants/profile.constants";

const dateTimeSchema =
  z.iso.datetime({
    offset: true,
  });

export const profileFullNameSchema =
  z.string()
    .trim()
    .min(
      PROFILE_LIMITS.MIN_FULL_NAME_LENGTH,
      "Enter at least two characters."
    )
    .max(
      PROFILE_LIMITS.MAX_FULL_NAME_LENGTH
    )
    .refine(
      (value) =>
        !/[\u0000-\u001f\u007f-\u009f]/u.test(value),

      "Full name contains invalid characters."
    );

export const administratorPersonalProfileSchema =
  z.object({

    userId: z.uuid(),

    fullName: z.string().min(1),

    email: z.email(),

    role: z.enum([
      "SUPER_ADMIN",
      "NATIONAL_ADMIN",
      "STATE_ADMIN",
    ]),

    stateId: z.uuid().nullable(),

    stateName: z.string().nullable(),

    isActive: z.literal(true),

    emailConfirmed: z.boolean(),

    createdAt: dateTimeSchema,

    updatedAt: dateTimeSchema,

    lastSignInAt:
      dateTimeSchema.nullable(),

  })
  .strict();

export const updateAdministratorProfileSchema =
  z.object({

    requestId: z.uuid(),

    fullName: profileFullNameSchema,

    expectedFullName:
      z.string().min(1).max(500),

  })
  .strict();

export const updateAdministratorProfileResultSchema =
  z.object({

    userId: z.uuid(),

    fullName: profileFullNameSchema,

    changed: z.boolean(),

    reused: z.boolean(),

  })
  .strict();

export const administratorProfileHistoryRecordSchema =
  z.object({

    id: z.uuid(),

    previousFullName: z.string(),

    newFullName: profileFullNameSchema,

    createdAt: dateTimeSchema,

  })
  .strict();

export const administratorProfileHistorySchema =
  z.array(
    administratorProfileHistoryRecordSchema
  )
  .max(
    PROFILE_LIMITS.MAX_HISTORY_RECORDS
  );

export const newAdministratorPasswordSchema =
  z.string()
    .min(
      PROFILE_LIMITS.MIN_PASSWORD_LENGTH,
      "Use at least 12 characters."
    )
    .max(
      PROFILE_LIMITS.MAX_PASSWORD_LENGTH,
      "Password is too long."
    )
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <=
          PROFILE_LIMITS.MAX_PASSWORD_LENGTH,

      "Password exceeds the supported byte length."
    );

export const changeAdministratorPasswordSchema =
  z.object({

    currentPassword:
      z.string()
        .min(1, "Enter your current password.")
        .max(1024),

    newPassword:
      newAdministratorPasswordSchema,

    confirmPassword:
      z.string().max(72),

  })
  .strict()
  .superRefine((value, context) => {

    if (
      value.newPassword !==
        value.confirmPassword
    ) {

      context.addIssue({

        code: "custom",

        path: ["confirmPassword"],

        message: "Passwords do not match.",

      });

    }

    if (
      value.currentPassword ===
        value.newPassword
    ) {

      context.addIssue({

        code: "custom",

        path: ["newPassword"],

        message:
          "Your new password must differ from your current password.",

      });

    }

  });

export const passwordRecoveryRequestSchema =
  z.object({

    email:
      z.string()
        .trim()
        .max(254)
        .pipe(z.email())
        .transform(
          (value) => value.toLowerCase()
        ),

  })
  .strict();

export const passwordResetSchema =
  z.object({

    password:
      newAdministratorPasswordSchema,

    confirmPassword:
      z.string().max(72),

  })
  .strict()
  .refine(
    (value) =>
      value.password === value.confirmPassword,

    {
      path: ["confirmPassword"],

      message: "Passwords do not match.",
    }
  );