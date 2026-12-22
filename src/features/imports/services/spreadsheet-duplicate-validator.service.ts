
import "server-only";

import type {
  ResolvedImportParticipant,
  ImportValidationErrorCode,
} from "../types/import-validation.types";

import type {
  ImportDuplicateFinding,
} from "../types/import-duplicate.types";

import {
  normalizeDuplicateIdentifier,
  normalizeDuplicateNin,
  createAdmissionDuplicateKey,
  createIdentityDuplicateKey,
  groupDuplicateValues,
} from "../utils/import-duplicate-keys";

import {
  normalizePassportFilename,
} from "../utils/passport-filename";

interface IndexedParticipant {
  candidateId: number;

  participant: ResolvedImportParticipant;
}

interface DuplicateRule {
  code: ImportValidationErrorCode;

  message: string;

  field: string;

  severity: "ERROR" | "WARNING";

  getKey: (
    item: IndexedParticipant
  ) => string | null;
}

const duplicateRules: DuplicateRule[] = [
  {
    code: "DUPLICATE_PARTICIPANT_REFERENCE",

    message:
      "This participant reference appears more than once in the import.",

    field: "participantRef",

    severity: "ERROR",

    getKey: ({ participant }) =>
      normalizeDuplicateIdentifier(
        participant.input.participantRef
      ) || null,
  },

  {
    code: "DUPLICATE_PASSPORT_FILENAME",

    message:
      "This passport filename has been assigned to multiple participant records.",

    field: "passportFilename",

    severity: "ERROR",

    getKey: ({ participant }) =>
      normalizePassportFilename(
        participant.input.passportFilename
      ),
  },

  {
    code: "DUPLICATE_ADMISSION_NUMBER",

    message:
      "Multiple participants from the same school have the same admission number.",

    field: "admissionNumber",

    severity: "ERROR",

    getKey: ({ participant }) => {
      const admissionNumber =
        participant.input.personal
          .admissionNumber;

      if (
        !participant.schoolId ||
        !admissionNumber.trim()
      ) {
        return null;
      }

      return createAdmissionDuplicateKey(
        participant.schoolId,

        admissionNumber
      );
    },
  },

  {
    code: "DUPLICATE_NIN",

    message:
      "The same identity number appears in multiple participant records.",

    field: "nin",

    severity: "ERROR",

    getKey: ({ participant }) =>
      normalizeDuplicateNin(
        participant.input.personal.nin
      ),
  },

  {
    code: "POSSIBLE_DUPLICATE_PARTICIPANT",

    message:
      "Another participant has matching names, school and date of birth. Manual review is required.",

    field: "personal",

    severity: "WARNING",

    getKey: ({ participant }) => {
      const {
        surname,
        firstName,
        dateOfBirth,
      } = participant.input.personal;

      if (
        !participant.schoolId ||
        !surname.trim() ||
        !firstName.trim() ||
        !dateOfBirth.trim()
      ) {
        return null;
      }

      return createIdentityDuplicateKey(
        participant.schoolId,

        surname,

        firstName,

        dateOfBirth
      );
    },
  },
];

export function detectSpreadsheetDuplicates(
  participants: ResolvedImportParticipant[]
): ImportDuplicateFinding[] {
  const findings:
    ImportDuplicateFinding[] = [];

  const indexedParticipants =
    participants.map(
      (participant, index) => ({
        candidateId: index + 1,

        participant,
      })
    );

  for (const rule of duplicateRules) {
    const duplicateGroups =
      groupDuplicateValues(
        indexedParticipants,

        rule.getKey
      );

    for (const group of duplicateGroups) {
      for (const item of group) {
        findings.push({
          candidateId:
            item.candidateId,

          issue: {
            code: rule.code,

            severity: rule.severity,

            message: rule.message,

            participantRef:
              item.participant.input
                .participantRef,

            source:
              item.participant.input.source,

            field: rule.field,
          },
        });
      }
    }
  }

  return findings;
}
