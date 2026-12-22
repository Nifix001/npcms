import { z } from "zod";

import {
  BULK_REGISTRATION_FINAL_STATUSES,
} from "../constants/bulk-registration.constants";

import {
  importValidationRunSchema,
} from "./import-validation-run.schema";

export const bulkRegistrationRequestSchema = z
  .object({
    jobId: z.string().uuid(),

    input: importValidationRunSchema,
  })
  .strict();

export const bulkRegistrationResultSchema = z
  .object({
    jobId: z.string().uuid(),

    status: z.enum(
      BULK_REGISTRATION_FINAL_STATUSES
    ),

    totalParticipants: z.number().int().nonnegative(),

    importedParticipants: z.number().int().nonnegative(),

    failedParticipants: z.number().int().nonnegative(),

    skippedParticipants: z.number().int().nonnegative(),
  })
  .strict()
  .superRefine((result, context) => {
    const total =
      result.importedParticipants +
      result.failedParticipants +
      result.skippedParticipants;

    if (total !== result.totalParticipants) {
      context.addIssue({
        code: "custom",
        message: "Registration result totals are inconsistent.",
      });
    }

    if (
      result.status === "COMPLETED" &&
      (
        result.totalParticipants === 0 ||
        result.importedParticipants !==
          result.totalParticipants
      )
    ) {
      context.addIssue({
        code: "custom",
        message: "Invalid completed registration result.",
      });
    }

    if (
      result.status === "PARTIALLY_COMPLETED" &&
      (
        result.importedParticipants === 0 ||
        result.importedParticipants ===
          result.totalParticipants
      )
    ) {
      context.addIssue({
        code: "custom",
        message: "Invalid partial registration result.",
      });
    }

    if (
      result.status === "FAILED" &&
      result.importedParticipants !== 0
    ) {
      context.addIssue({
        code: "custom",
        message: "Invalid failed registration result.",
      });
    }
  });