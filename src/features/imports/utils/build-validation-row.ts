
import "server-only";

import type {
  ValidatedImportParticipant,
} from "../types/validated-registration.types";

import type {
  PersistedValidationRow,

  PersistedValidationIssue,
} from "../types/import-validation-persistence.types";

import {
  IMPORT_MANUAL_REVIEW_CODES,

  IMPORT_PERSISTENCE_LIMITS,
} from "../constants/import-validation-persistence.constants";

import {
  IMPORT_VALIDATION_ERROR_CODES,
} from "../constants/import-validation.constants";

import {
  PARTICIPANT_REFERENCE_PATTERN,
} from "../constants/import-parser.constants";

import {
  validatePassportFilename,
} from "./passport-filename";

import {
  persistedValidationRowSchema,
} from "../schemas/import-validation-persistence.schema";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

const allowedIssueCodes =
  new Set<string>(
    IMPORT_VALIDATION_ERROR_CODES
  );

function sanitizeIssues(
  participant: ValidatedImportParticipant
): PersistedValidationIssue[] {

  const issues =
    new Map<string, PersistedValidationIssue>();

  for (const issue of participant.issues) {

    if (
      !allowedIssueCodes.has(issue.code)
    ) {
      throw new BulkManagementError(
        "Unsupported validation issue code.",

        "INTERNAL_ERROR"
      );
    }

    const key =
      `${issue.code}:${issue.severity}`;

    issues.set(key, {
      code: issue.code,

      severity: issue.severity,
    });
  }

  const result =
    Array.from(issues.values());

  if (
    result.length >
    IMPORT_PERSISTENCE_LIMITS
      .MAX_ISSUES_PER_ROW
  ) {
    throw new BulkManagementError(
      "Participant validation issue limit exceeded.",

      "VALIDATION_ERROR"
    );
  }

  return result;
}

export function buildPersistedValidationRow(
  participant: ValidatedImportParticipant
): PersistedValidationRow {

  const issues =
    sanitizeIssues(participant);

  const requiresManualReview =
    participant.issues.some(
      (issue) =>
        IMPORT_MANUAL_REVIEW_CODES.some(
          (code) =>
            code === issue.code
        )
    );

  const participantRef =
    PARTICIPANT_REFERENCE_PATTERN.test(
      participant.participantRef
    )
      ? participant.participantRef
      : null;

  const passport =
    validatePassportFilename(
      participant.passportFilename
    );

  const row = {
    rowNumber:
      participant.source.rowNumber,

    participantRef,

    passportFilename:
      passport.valid &&
      participant.status === "VALID"
        ? passport.filename
        : null,

    status: participant.status,

    requiresManualReview,

    issues,
  };

  return persistedValidationRowSchema.parse(
    row
  );
}

export function buildPersistedValidationRows(
  participants: ValidatedImportParticipant[]
): PersistedValidationRow[] {

  const rows =
    participants.map(
      buildPersistedValidationRow
    );

  const rowNumbers =
    new Set<number>();

  for (const row of rows) {

    if (
      rowNumbers.has(row.rowNumber)
    ) {
      throw new BulkManagementError(
        "Validation results contain repeated source rows.",

        "INTERNAL_ERROR"
      );
    }

    rowNumbers.add(
      row.rowNumber
    );
  }

  return rows;
}
