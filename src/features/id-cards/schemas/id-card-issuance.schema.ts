import { z } from "zod";

import {
  ID_CARD_BIOMETRIC_BASES,
} from "../constants/id-card-issuance.constants";

export const idCardEligibilityRequestSchema = z
  .object({
    participantId: z.uuid(),
  })
  .strict();

export const idCardEligibilityChecksSchema = z
  .object({
    registrationActive: z.boolean(),

    verified: z.boolean(),

    passportPhoto: z.boolean(),

    signedRegistrationForm: z.boolean(),

    biometrics: z.boolean(),

    sportsRegistration: z.boolean(),

    editionValid: z.boolean(),
  })
  .strict();

export const idCardEligibilitySchema = z
  .object({
    participantId: z.uuid(),

    stateId: z.uuid(),

    editionId: z.uuid(),

    eligible: z.boolean(),

    checks: idCardEligibilityChecksSchema,

    biometricBasis: z.enum(
      ID_CARD_BIOMETRIC_BASES
    ),

    existingCardId: z.uuid().nullable(),

    expiresAt: z.iso.datetime({
      offset: true,
    }),
  })
  .strict()
  .superRefine((value, ctx) => {
    const allChecksPassed = Object.values(
      value.checks
    ).every(Boolean);

    if (value.eligible !== allChecksPassed) {
      ctx.addIssue({
        code: "custom",

        path: ["eligible"],

        message:
          "Eligibility does not match the required checks.",
      });
    }

    const biometricsComplete =
      value.biometricBasis !== "INCOMPLETE";

    if (
      value.checks.biometrics !==
      biometricsComplete
    ) {
      ctx.addIssue({
        code: "custom",

        path: ["biometricBasis"],

        message:
          "Biometric eligibility is inconsistent.",
      });
    }
  });

export const idCardIssuanceResultSchema = z
  .object({
    cardId: z.uuid(),

    cardNumber: z.string().min(5).max(80),

    participantId: z.uuid(),

    version: z.number().int().positive(),

    status: z.literal("ACTIVE"),

    issuedAt: z.iso.datetime({
      offset: true,
    }),

    expiresAt: z.iso.datetime({
      offset: true,
    }),

    reused: z.boolean(),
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

        message:
          "Card expiration must follow issuance.",
      });
    }
  });