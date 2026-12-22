import type {
  ParsedParticipantRow,
  ParsedSportEntry,
  NormalizedImportParticipant,
  ImportParserOptions,
} from "../types/import-parser.types";

import {
  ImportIssueCollector,
} from "../utils/import-parser-error";

import {
  assertImportNotAborted,
} from "../utils/import-file-validation";

export interface ParticipantLinkingResult {
  participants:
    NormalizedImportParticipant[];

  linkedSportEntries: number;

  orphanSportEntries: number;

  ambiguousSportEntries: number;

  participantsWithoutSports: number;
}

export function linkParticipantsAndSports(
  participantRows:
    ParsedParticipantRow[],

  sportEntries:
    ParsedSportEntry[],

  issues: ImportIssueCollector,

  options: ImportParserOptions
): ParticipantLinkingResult {
  const participants:
    NormalizedImportParticipant[] =
    participantRows.map(
      (participant) => ({
        ...participant,
        sports: [],
      })
    );

  const participantMap =
    new Map<
      string,
      NormalizedImportParticipant[]
    >();

  let linkedSportEntries = 0;

  let orphanSportEntries = 0;

  let ambiguousSportEntries = 0;

  let participantsWithoutSports = 0;

  const total =
    participants.length +
    sportEntries.length;

  let processed = 0;

  options.onProgress?.({
    stage: "LINKING_RECORDS",

    processed: 0,

    total,

    message:
      "Linking participants to sporting entries...",
  });

  for (const participant of participants) {
    assertImportNotAborted(
      options.signal
    );

    if (!participant.participantRef) {
      continue;
    }

    const existing =
      participantMap.get(
        participant.participantRef
      ) ?? [];

    existing.push(participant);

    participantMap.set(
      participant.participantRef,
      existing
    );
  }

  for (const entry of sportEntries) {
    assertImportNotAborted(
      options.signal
    );

    processed++;

    if (!entry.participantRef) {
      orphanSportEntries++;

      continue;
    }

    const matches =
      participantMap.get(
        entry.participantRef
      );

    if (!matches?.length) {
      orphanSportEntries++;

      issues.addError(
        "UNKNOWN_PARTICIPANT_REFERENCE",

        "This sporting entry does not have a corresponding participant record.",

        entry.source,

        entry.participantRef
      );

      continue;
    }

    if (matches.length !== 1) {
      ambiguousSportEntries++;

      issues.addError(
        "DUPLICATE_PARTICIPANT_REFERENCE",

        "This sporting entry cannot be assigned because its participant reference is ambiguous.",

        entry.source,

        entry.participantRef
      );

      continue;
    }

    matches[0].sports.push(entry);

    linkedSportEntries++;

    if (processed % 100 === 0) {
      options.onProgress?.({
        stage: "LINKING_RECORDS",

        processed,

        total,

        message:
          "Associating sporting entries...",
      });
    }
  }

  for (const participant of participants) {
    assertImportNotAborted(
      options.signal
    );

    processed++;

    const hasSport =
      participant.sports.some(
        (entry) =>
          Boolean(entry.sportCode)
      );

    if (!hasSport) {
      participantsWithoutSports++;

      issues.addError(
        "MISSING_SPORT_ENTRY",

        "Each participant must have at least one sporting entry.",

        participant.source,

        participant.participantRef ||
          undefined
      );
    }
  }

  options.onProgress?.({
    stage: "LINKING_RECORDS",

    processed: total,

    total,

    message:
      "Participant and sport linking completed.",
  });

  return {
    participants,

    linkedSportEntries,

    orphanSportEntries,

    ambiguousSportEntries,

    participantsWithoutSports,
  };
}
