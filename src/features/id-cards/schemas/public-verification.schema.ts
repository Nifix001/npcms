import { z } from "zod";

import {
  idCardTokenSchema,
} from "./id-card-qr.schema";

import {
  PUBLIC_VERIFICATION_STATUSES,
} from "../constants/public-verification.constants";

export const publicVerificationRequestSchema =
  z.object({
    token: idCardTokenSchema,
  }).strict();

export const publicVerificationRateLimitSchema =
  z.object({
    allowed: z.boolean(),

    retryAfter: z
      .number()
      .int()
      .min(0)
      .max(60),
  }).strict().superRefine(
    (value, context) => {
      if (
        value.allowed &&
        value.retryAfter !== 0
      ) {
        context.addIssue({
          code: "custom",

          path: ["retryAfter"],

          message:
            "Allowed requests cannot have a retry delay.",
        });
      }

      if (
        !value.allowed &&
        value.retryAfter < 1
      ) {
        context.addIssue({
          code: "custom",

          path: ["retryAfter"],

          message:
            "Blocked requests require a retry delay.",
        });
      }
    }
  );

export const publicVerificationResponseSchema =
  z.object({
    status: z.enum(
      PUBLIC_VERIFICATION_STATUSES
    ),

    valid: z.boolean(),

    message: z
      .string()
      .min(1)
      .max(500),

    checkedAt: z
      .iso.datetime({
        offset: true,
      })
      .optional(),

    retryAfter: z
      .number()
      .int()
      .min(1)
      .max(60)
      .optional(),
  }).strict().superRefine(
    (value, context) => {
      if (
        value.valid !==
        (value.status === "VALID")
      ) {
        context.addIssue({
          code: "custom",

          path: ["valid"],

          message:
            "Verification status is inconsistent.",
        });
      }

      if (
        value.status ===
          "RATE_LIMITED" &&
        value.retryAfter === undefined
      ) {
        context.addIssue({
          code: "custom",

          path: ["retryAfter"],

          message:
            "A retry delay is required.",
        });
      }
    }
  );