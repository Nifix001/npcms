
import { z } from "zod";

import {
  IMPORT_PERSISTENCE_LIMITS,

  IMPORT_VALIDATION_ROW_STATUSES,

  IMPORT_VALIDATION_FAILURE_CODES,

  IMPORT_MANUAL_REVIEW_CODES,

  VALIDATION_ISSUE_CODE_PATTERN,

  VALIDATION_FINGERPRINT_PATTERN,
} from "../constants/import-validation-persistence.constants";

import {
  PARTICIPANT_REFERENCE_PATTERN,
} from "../constants/import-parser.constants";

import {
  validatePassportFilename,
} from "../utils/passport-filename";

export const persistedValidationIssueSchema =
  z.object({
    code: z
      .string()
      .regex(
        VALIDATION_ISSUE_CODE_PATTERN
      ),

    severity: z.enum([
      "ERROR",
      "WARNING",
    ]),
  })
  .strict();

export const persistedValidationRowSchema =
  z.object({
    rowNumber: z
      .number()
      .int()
      .min(2)
      .max(
        IMPORT_PERSISTENCE_LIMITS
          .MAX_SOURCE_ROW_NUMBER
      ),

    participantRef: z
      .string()
      .regex(
        PARTICIPANT_REFERENCE_PATTERN
      )
      .nullable(),

    passportFilename: z
      .string()
      .max(
        IMPORT_PERSISTENCE_LIMITS
          .MAX_PASSPORT_FILENAME_LENGTH
      )
      .refine(
        (value) =>
          validatePassportFilename(value).valid,
        "Invalid passport filename."
      )
      .nullable(),

    status: z.enum(
      IMPORT_VALIDATION_ROW_STATUSES
    ),

    requiresManualReview: z.boolean(),

    issues: z
      .array(
        persistedValidationIssueSchema
      )
      .max(
        IMPORT_PERSISTENCE_LIMITS
          .MAX_ISSUES_PER_ROW
      ),
  })
  .strict()
  .superRefine((row, context) => {

    const hasErrors = row.issues.some(
      (issue) =>
        issue.severity === "ERROR"
    );

    const requiresReview =
      row.issues.some(
        (issue) =>
          IMPORT_MANUAL_REVIEW_CODES.some(
            (code) =>
              code === issue.code
          )
      );

    if (
      row.status === "VALID" &&
      hasErrors
    ) {
      context.addIssue({
        code: "custom",

        path: ["status"],

        message:
          "Valid rows cannot contain blocking errors.",
      });
    }

    if (
      row.status !== "VALID" &&
      !hasErrors
    ) {
      context.addIssue({
        code: "custom",

        path: ["issues"],

        message:
          "Rejected rows require validation errors.",
      });
    }

    if (
      row.status === "VALID" &&
      !row.participantRef
    ) {
      context.addIssue({
        code: "custom",

        path: ["participantRef"],

        message:
          "Participant reference is required.",
      });
    }

    if (
      requiresReview &&
      !row.requiresManualReview
    ) {
      context.addIssue({
        code: "custom",

        path: ["requiresManualReview"],

        message:
          "Manual review is required.",
      });
    }
  });

export const beginImportValidationSchema =
  z.object({
    jobId: z.string().uuid(),

    totalRows: z
      .number()
      .int()
      .min(1)
      .max(
        IMPORT_PERSISTENCE_LIMITS
          .MAX_PARTICIPANTS
      ),

    inputHash: z
      .string()
      .regex(
        VALIDATION_FINGERPRINT_PATTERN
      ),
  })
  .strict();

export const saveImportValidationRowsSchema =
  z.object({
    jobId: z.string().uuid(),

    validationRunId: z.string().uuid(),

    rows: z
      .array(
        persistedValidationRowSchema
      )
      .min(1)
      .max(
        IMPORT_PERSISTENCE_LIMITS
          .ROW_BATCH_SIZE
      ),
  })
  .strict();

export const completeImportValidationSchema =
  z.object({
    jobId: z.string().uuid(),

    validationRunId: z.string().uuid(),
  })
  .strict();

export const failImportValidationSchema =
  completeImportValidationSchema
    .extend({
      reasonCode: z.enum(
        IMPORT_VALIDATION_FAILURE_CODES
      ),
    })
    .strict();

const countSchema =
  z.number().int().nonnegative();

export const importValidationSummarySchema =
  z.object({
    totalParticipants: countSchema,

    validParticipants: countSchema,

    invalidParticipants: countSchema,

    duplicateParticipants: countSchema,

    participantsRequiringReview: countSchema,

    readyParticipants: countSchema,

    canProceedToRegistration: z.boolean(),
  })
  .strict()
  .superRefine((summary, context) => {

    const total =
      summary.validParticipants +
      summary.invalidParticipants +
      summary.duplicateParticipants;

    if (
      total !== summary.totalParticipants
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Validation summary totals are inconsistent.",
      });
    }

    if (
      summary.readyParticipants +
      summary.participantsRequiringReview !==
      summary.validParticipants
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Registration readiness totals are inconsistent.",
      });
    }

    if (
      summary.canProceedToRegistration !==
      (summary.readyParticipants > 0)
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Invalid registration readiness status.",
      });
    }
  });
