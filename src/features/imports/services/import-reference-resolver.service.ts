
import "server-only";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  ImportValidationParticipantInput,
} from "../schemas/import-validation.schema";

import type {
  ImportValidationContext,
  ImportValidationIssue,
  ImportReferenceIndex,
  ResolvedImportParticipant,
  ResolvedImportSportEntry,
  ImportReferenceResolutionResult,
} from "../types/import-validation.types";

import type {
  TemplateSchool,
  TemplateSport,
  TemplateEvent,
} from "../types/registration-template.types";

function normalizeCode(
  value: string
): string {
  return value
    .trim()
    .normalize("NFC")
    .toUpperCase();
}

function createEventKey(
  sportId: string,
  eventCode: string
): string {
  return JSON.stringify([
    sportId,
    normalizeCode(eventCode),
  ]);
}

function addUniqueReference<T>(
  map: Map<string, T>,
  key: string,
  value: T
): void {
  if (map.has(key)) {
    throw new BulkManagementError(
      "Conflicting registration reference codes exist in the database. Contact an administrator.",
      "CONFLICT"
    );
  }

  map.set(key, value);
}

export function buildImportReferenceIndex(
  context: ImportValidationContext
): ImportReferenceIndex {
  const schoolsByCode =
    new Map<string, TemplateSchool>();

  const sportsByCode =
    new Map<string, TemplateSport>();

  const eventsBySportAndCode =
    new Map<string, TemplateEvent>();

  const eventCodes =
    new Set<string>();

  const activeSportIds =
    new Set<string>();

  for (
    const school
    of context.reference.schools
  ) {
    if (
      school.stateId !== context.stateId
    ) {
      throw new BulkManagementError(
        "An invalid school reference was returned for the selected state.",
        "INTERNAL_ERROR"
      );
    }

    addUniqueReference(
      schoolsByCode,
      normalizeCode(school.code),
      school
    );
  }

  for (
    const sport
    of context.reference.sports
  ) {
    addUniqueReference(
      sportsByCode,
      normalizeCode(sport.code),
      sport
    );

    activeSportIds.add(sport.id);
  }

  for (
    const event
    of context.reference.events
  ) {
    if (
      event.editionId !==
      context.editionId
    ) {
      throw new BulkManagementError(
        "An invalid championship event reference was returned.",
        "INTERNAL_ERROR"
      );
    }

    if (
      !activeSportIds.has(event.sportId)
    ) {
      continue;
    }

    addUniqueReference(
      eventsBySportAndCode,

      createEventKey(
        event.sportId,
        event.code
      ),

      event
    );

    eventCodes.add(
      normalizeCode(event.code)
    );
  }

  return {
    schoolsByCode,

    sportsByCode,

    eventsBySportAndCode,

    eventCodes,
  };
}

export function resolveImportReferences(
  participants:
    ImportValidationParticipantInput[],

  context:
    ImportValidationContext
): ImportReferenceResolutionResult {
  const index =
    buildImportReferenceIndex(
      context
    );

  const resolvedParticipants:
    ResolvedImportParticipant[] = [];

  const allIssues:
    ImportValidationIssue[] = [];

  let resolvedSchools = 0;

  let resolvedSportEntries = 0;

  let unresolvedParticipants = 0;

  for (const participant of participants) {
    const issues:
      ImportValidationIssue[] = [];

    const resolvedSports:
      ResolvedImportSportEntry[] = [];

    const school =
      index.schoolsByCode.get(
        normalizeCode(
          participant.schoolCode
        )
      ) ?? null;

    if (!school) {
      issues.push({
        code: "SCHOOL_NOT_FOUND",

        severity: "ERROR",

        message:
          "The school code does not belong to an available school in the selected state.",

        source: participant.source,

        participantRef:
          participant.participantRef,

        field: "schoolCode",
      });
    } else {
      resolvedSchools++;
    }

    for (const entry of participant.sports) {
      const sport =
        index.sportsByCode.get(
          normalizeCode(
            entry.sportCode
          )
        );

      if (!sport) {
        issues.push({
          code: "SPORT_NOT_FOUND",

          severity: "ERROR",

          message:
            "The selected sport does not exist or is no longer active.",

          source: entry.source,

          participantRef:
            participant.participantRef,

          field: "sportCode",
        });

        continue;
      }

      let event:
        TemplateEvent | null = null;

      if (entry.eventCode) {
        event =
          index.eventsBySportAndCode.get(
            createEventKey(
              sport.id,
              entry.eventCode
            )
          ) ?? null;

        if (!event) {
          const codeExists =
            index.eventCodes.has(
              normalizeCode(
                entry.eventCode
              )
            );

          issues.push({
            code: codeExists
              ? "EVENT_SPORT_MISMATCH"
              : "EVENT_NOT_FOUND",

            severity: "ERROR",

            message: codeExists
              ? "The event code does not belong to the selected sport."
              : "The event is unavailable in the selected championship edition.",

            source: entry.source,

            participantRef:
              participant.participantRef,

            field: "eventCode",
          });

          continue;
        }
      }

      resolvedSports.push({
        source: entry.source,

        participantRef:
          participant.participantRef,

        sportId: sport.id,

        eventId: event?.id ?? null,

        sport,

        event,

        attributes: entry.attributes,
      });

      resolvedSportEntries++;
    }

    if (resolvedSports.length === 0) {
      issues.push({
        code: "MISSING_SPORT_ENTRY",

        severity: "ERROR",

        message:
          "No valid sporting entry could be resolved for this participant.",

        source: participant.source,

        participantRef:
          participant.participantRef,

        field: "sports",
      });
    }

    if (issues.length > 0) {
      unresolvedParticipants++;
    }

    allIssues.push(...issues);

    resolvedParticipants.push({
      input: participant,

      stateId: context.stateId,

      editionId: context.editionId,

      schoolId: school?.id ?? null,

      school,

      sports: resolvedSports,

      issues,
    });
  }

  return {
    participants:
      resolvedParticipants,

    issues: allIssues,

    resolvedSchools,

    resolvedSportEntries,

    unresolvedParticipants,
  };
}
