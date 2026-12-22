
import "server-only";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  ResolvedImportParticipant,
  ImportValidationContext,
  ImportValidationIssue,
  ImportValidationErrorCode,
} from "../types/import-validation.types";

import type {
  ValidatedImportParticipant,
} from "../types/validated-registration.types";

import type {
  ImportDuplicateFinding,
  ImportDuplicateResult,
  ImportDuplicateSummary,
} from "../types/import-duplicate.types";

import {
  detectSpreadsheetDuplicates,
} from "./spreadsheet-duplicate-validator.service";

import {
  detectDatabaseDuplicates,
} from "./database-duplicate-validator.service";

import type {
  DatabaseDuplicateChecker,
} from "./database-duplicate-validator.service";

import {
  checkSupabaseParticipantDuplicates,
} from "./supabase-duplicate-checker.service";

const BLOCKING_DUPLICATE_CODES =
  new Set<ImportValidationErrorCode>([
    "DUPLICATE_PARTICIPANT_REFERENCE",

    "DUPLICATE_PASSPORT_FILENAME",

    "DUPLICATE_ADMISSION_NUMBER",

    "DUPLICATE_NIN",

    "EXISTING_PARTICIPANT",
  ]);

function applyDuplicateFindings(
  participants: ValidatedImportParticipant[],

  findings: ImportDuplicateFinding[]
): ValidatedImportParticipant[] {
  const issuesByCandidate =
    new Map<
      number,
      ImportValidationIssue[]
    >();

  for (const finding of findings) {
    const existing =
      issuesByCandidate.get(
        finding.candidateId
      ) ?? [];

    existing.push(finding.issue);

    issuesByCandidate.set(
      finding.candidateId,

      existing
    );
  }

  return participants.map(
    (participant, index) => {
      const additionalIssues =
        issuesByCandidate.get(
          index + 1
        ) ?? [];

      const issues = [
        ...participant.issues,

        ...additionalIssues,
      ];

      const hasBlockingDuplicate =
        issues.some(
          (issue) =>
            issue.severity === "ERROR" &&
            BLOCKING_DUPLICATE_CODES.has(
              issue.code
            )
        );

      const hasErrors =
        issues.some(
          (issue) =>
            issue.severity === "ERROR"
        );

      if (
        participant.status === "INVALID"
      ) {
        return {
          ...participant,

          registrationData: null,

          issues,
        };
      }

      if (hasBlockingDuplicate) {
        return {
          ...participant,

          status: "DUPLICATE",

          registrationData: null,

          issues,
        };
      }

      if (hasErrors) {
        return {
          ...participant,

          status: "INVALID",

          registrationData: null,

          issues,
        };
      }

      return {
        ...participant,

        issues,
      };
    }
  );
}

function createDuplicateSummary(
  participants: ValidatedImportParticipant[]
): ImportDuplicateSummary {
  return {
    totalParticipants:
      participants.length,

    validParticipants:
      participants.filter(
        (participant) =>
          participant.status === "VALID"
      ).length,

    invalidParticipants:
      participants.filter(
        (participant) =>
          participant.status === "INVALID"
      ).length,

    duplicateParticipants:
      participants.filter(
        (participant) =>
          participant.status === "DUPLICATE"
      ).length,

    participantsRequiringReview:
      participants.filter(
        (participant) =>
          participant.issues.some(
            (issue) =>
              issue.code ===
              "POSSIBLE_DUPLICATE_PARTICIPANT"
          )
      ).length,
  };
}

export async function validateImportDuplicates(
  resolvedParticipants:
    ResolvedImportParticipant[],

  validatedParticipants:
    ValidatedImportParticipant[],

  context:
    ImportValidationContext,

  checker: DatabaseDuplicateChecker =
    checkSupabaseParticipantDuplicates
): Promise<ImportDuplicateResult> {
  if (
    resolvedParticipants.length !==
    validatedParticipants.length
  ) {
    throw new BulkManagementError(
      "Participant validation records are inconsistent.",

      "INTERNAL_ERROR"
    );
  }

  resolvedParticipants.forEach(
    (participant, index) => {
      const validated =
        validatedParticipants[index];

      if (
        participant.input.participantRef !==
          validated.participantRef ||
        participant.input.source.rowNumber !==
          validated.source.rowNumber ||
        participant.input.source.worksheet !==
          validated.source.worksheet
      ) {
        throw new BulkManagementError(
          "Participant validation records could not be matched safely.",

          "INTERNAL_ERROR"
        );
      }
    }
  );

  const spreadsheetFindings =
    detectSpreadsheetDuplicates(
      resolvedParticipants
    );

  const spreadsheetValidated =
    applyDuplicateFindings(
      validatedParticipants,

      spreadsheetFindings
    );

  const databaseFindings =
    await detectDatabaseDuplicates(
      spreadsheetValidated,

      context,

      checker
    );

  const participants =
    applyDuplicateFindings(
      spreadsheetValidated,

      databaseFindings
    );

  return {
    participants,

    issues:
      participants.flatMap(
        (participant) =>
          participant.issues
      ),

    summary:
      createDuplicateSummary(
        participants
      ),
  };
}
