
import type {
  NormalizedImportParticipant,
  ImportSourceLocation,
} from "../types/import-parser.types";

import {
  ImportIssueCollector,
} from "../utils/import-parser-error";

import {
  validatePassportFilename,
} from "../utils/passport-filename";

export interface PassportMappingEntry {
  participantRef: string;

  filename: string;

  matchingKey: string;

  source: ImportSourceLocation;
}

export interface PassportMappingResult {
  mappings: PassportMappingEntry[];

  participantsWithPassportFilename:
    number;

  participantsWithoutPassportFilename:
    number;

  duplicateFilenameCount: number;

  conflictingParticipantCount: number;
}

export function validatePassportMappings(
  participants:
    NormalizedImportParticipant[],

  issues: ImportIssueCollector
): PassportMappingResult {
  const mappingGroups =
    new Map<
      string,
      PassportMappingEntry[]
    >();

  const mappings:
    PassportMappingEntry[] = [];

  let participantsWithPassportFilename = 0;

  let participantsWithoutPassportFilename = 0;

  let duplicateFilenameCount = 0;

  let conflictingParticipantCount = 0;

  for (const participant of participants) {
    const result =
      validatePassportFilename(
        participant.passportFilename
      );

    if (!result.valid) {
      issues.addError(
        "INVALID_PASSPORT_FILENAME",

        result.error,

        {
          ...participant.source,
          column: "Passport Filename",
        },

        participant.participantRef ||
          undefined
      );

      continue;
    }

    if (
      !result.filename ||
      !result.matchingKey
    ) {
      participantsWithoutPassportFilename++;

      continue;
    }

    participantsWithPassportFilename++;

    if (!participant.participantRef) {
      continue;
    }

    const mapping:
      PassportMappingEntry = {
        participantRef:
          participant.participantRef,

        filename: result.filename,

        matchingKey:
          result.matchingKey,

        source: {
          ...participant.source,
          column: "Passport Filename",
        },
      };

    const existing =
      mappingGroups.get(
        mapping.matchingKey
      ) ?? [];

    existing.push(mapping);

    mappingGroups.set(
      mapping.matchingKey,
      existing
    );
  }

  for (
    const group of mappingGroups.values()
  ) {
    if (group.length > 1) {
      duplicateFilenameCount++;

      conflictingParticipantCount +=
        group.length;

      for (const mapping of group) {
        issues.addError(
          "DUPLICATE_PASSPORT_FILENAME",

          "This passport filename has been assigned to more than one participant.",

          mapping.source,

          mapping.participantRef
        );
      }

      continue;
    }

    mappings.push(group[0]);
  }

  return {
    mappings,

    participantsWithPassportFilename,

    participantsWithoutPassportFilename,

    duplicateFilenameCount,

    conflictingParticipantCount,
  };
}
