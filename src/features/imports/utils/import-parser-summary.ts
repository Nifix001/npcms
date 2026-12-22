
import type {
  NormalizedImportParticipant,
  ImportParserSummary,
} from "../types/import-parser.types";

import type {
  ImportIssueCollector,
} from "./import-parser-error";

export interface CreateImportSummaryInput {
  participants:
    NormalizedImportParticipant[];

  participantRows: number;

  sportEntryRows: number;

  issues: ImportIssueCollector;
}

export function createImportParserSummary({
  participants,

  participantRows,

  sportEntryRows,

  issues,
}: CreateImportSummaryInput): ImportParserSummary {
  let linkedParticipants = 0;

  let participantsWithSports = 0;

  let participantsWithoutSports = 0;

  let participantsWithPassportFilename = 0;

  for (const participant of participants) {
    const hasSports =
      participant.sports.some(
        (entry) =>
          Boolean(entry.sportCode)
      );

    if (hasSports) {
      linkedParticipants++;

      participantsWithSports++;
    } else {
      participantsWithoutSports++;
    }

    if (participant.passportFilename) {
      participantsWithPassportFilename++;
    }
  }

  const issueSummary =
    issues.getSummary();

  return {
    participantRows,

    sportEntryRows,

    linkedParticipants,

    participantsWithSports,

    participantsWithoutSports,

    participantsWithPassportFilename,

    errorCount:
      issueSummary.errorCount,

    warningCount:
      issueSummary.warningCount,
  };
}

export function canProceedToImportValidation(
  participants:
    NormalizedImportParticipant[],

  issues: ImportIssueCollector
): boolean {
  if (participants.length === 0) {
    return false;
  }

  if (
    issues.hasErrors() ||
    issues.isTruncated()
  ) {
    return false;
  }

  return participants.every(
    (participant) =>
      Boolean(
        participant.participantRef &&
        participant.schoolCode
      ) &&
      participant.sports.some(
        (entry) =>
          Boolean(entry.sportCode)
      )
  );
}
