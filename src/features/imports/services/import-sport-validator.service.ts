
import "server-only";

import type {
  ResolvedImportParticipant,
  ResolvedImportSportEntry,
  ImportValidationIssue,
  ImportValidationErrorCode,
} from "../types/import-validation.types";

import type {
  ValidatedSportEntry,
  SportValidationResult,
} from "../types/validated-registration.types";

import {
  validateImportSportAttributes,
} from "./import-attribute-validator.service";

function createSportIssue(
  entry: ResolvedImportSportEntry,

  code: ImportValidationErrorCode,

  message: string,

  severity: "ERROR" | "WARNING" = "ERROR",

  field?: string
): ImportValidationIssue {
  return {
    code,

    severity,

    message,

    participantRef:
      entry.participantRef,

    source: entry.source,

    field,
  };
}

export function validateImportSportEntries(
  participant: ResolvedImportParticipant
): SportValidationResult {
  const entries: ValidatedSportEntry[] = [];

  const issues: ImportValidationIssue[] = [];

  const entryKeys = new Set<string>();

  const gender =
    participant.input.personal.gender
      .trim()
      .toUpperCase();

  for (const entry of participant.sports) {
    const entryIssues: ImportValidationIssue[] =
      [];

    const entryKey = JSON.stringify([
      entry.sportId,
      entry.eventId,
    ]);

    if (entryKeys.has(entryKey)) {
      issues.push(
        createSportIssue(
          entry,

          "DUPLICATE_SPORT_ENTRY",

          "This participant has already been registered for the same sport and event."
        )
      );

      continue;
    }

    entryKeys.add(entryKey);

    if (entry.event) {
      const category =
        entry.event.genderCategory
          .trim()
          .toUpperCase();

      if (
        ![
          "MALE",
          "FEMALE",
          "MIXED",
        ].includes(category)
      ) {
        entryIssues.push(
          createSportIssue(
            entry,

            "INVALID_REGISTRATION_CONFIGURATION",

            "The selected event has an unsupported gender category."
          )
        );
      } else if (
        category !== "MIXED" &&
        category !== gender
      ) {
        entryIssues.push(
          createSportIssue(
            entry,

            "EVENT_GENDER_MISMATCH",

            "The participant does not satisfy the selected event's gender category.",

            "ERROR",

            "gender"
          )
        );
      }

      if (
        entry.event.ageCategory?.trim()
      ) {
        entryIssues.push(
          createSportIssue(
            entry,

            "AGE_ELIGIBILITY_UNCONFIRMED",

            "This event has an age category that requires eligibility review.",

            "WARNING",

            "dateOfBirth"
          )
        );
      }
    }

    const attributeResult =
      validateImportSportAttributes(entry);

    entryIssues.push(
      ...attributeResult.issues
    );

    issues.push(...entryIssues);

    const hasErrors =
      entryIssues.some(
        (issue) =>
          issue.severity === "ERROR"
      );

    if (hasErrors) {
      continue;
    }

    entries.push({
      sportId: entry.sportId,

      eventId: entry.eventId,

      attributes:
        attributeResult.attributes,
    });
  }

  if (entries.length === 0) {
    issues.push({
      code: "MISSING_SPORT_ENTRY",

      severity: "ERROR",

      message:
        "The participant must have at least one valid sporting entry.",

      source: participant.input.source,

      participantRef:
        participant.input.participantRef,

      field: "sports",
    });
  }

  return {
    entries,
    issues,
  };
}
