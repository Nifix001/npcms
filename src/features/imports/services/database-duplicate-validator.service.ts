
import "server-only";

import { z } from "zod";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  IMPORT_VALIDATION_LIMITS,
} from "../constants/import-validation.constants";

import type {
  ValidatedImportParticipant,
} from "../types/validated-registration.types";

import type {
  ImportDuplicateCandidate,
  DatabaseDuplicateMatch,
  ImportDuplicateFinding,
} from "../types/import-duplicate.types";

import type {
  ImportValidationContext,
} from "../types/import-validation.types";

const databaseDuplicateMatchSchema = z
  .object({
    candidateId: z.number().int().positive(),

    admissionNumberExists: z.boolean(),

    ninExists: z.boolean(),

    possibleIdentityMatch: z.boolean(),
  })
  .strict();

const databaseDuplicateResponseSchema =
  z.array(databaseDuplicateMatchSchema);

export type DatabaseDuplicateChecker = (
  input: {
    stateId: string;

    editionId: string;

    candidates: ImportDuplicateCandidate[];
  }
) => Promise<unknown>;

function buildDuplicateCandidates(
  participants: ValidatedImportParticipant[]
): ImportDuplicateCandidate[] {
  const candidates:
    ImportDuplicateCandidate[] = [];

  participants.forEach(
    (participant, index) => {
      if (
        participant.status !== "VALID" ||
        !participant.registrationData
      ) {
        return;
      }

      const data =
        participant.registrationData;

      candidates.push({
        candidateId: index + 1,

        participantRef:
          participant.participantRef,

        rowNumber:
          participant.source.rowNumber,

        schoolId:
          data.schoolId,

        admissionNumber:
          data.personal.admissionNumber,

        surname:
          data.personal.surname,

        firstName:
          data.personal.firstName,

        dateOfBirth:
          data.personal.dateOfBirth,

        nin:
          data.personal.nin || null,
      });
    }
  );

  return candidates;
}

function splitIntoBatches<T>(
  values: T[],

  batchSize: number
): T[][] {
  const batches: T[][] = [];

  for (
    let index = 0;
    index < values.length;
    index += batchSize
  ) {
    batches.push(
      values.slice(
        index,

        index + batchSize
      )
    );
  }

  return batches;
}

function validateBatchResponse(
  response: unknown,

  candidates: ImportDuplicateCandidate[]
): DatabaseDuplicateMatch[] {
  const result =
    databaseDuplicateResponseSchema.safeParse(
      response
    );

  if (!result.success) {
    throw new BulkManagementError(
      "The database duplicate check returned an invalid response.",

      "INTERNAL_ERROR"
    );
  }

  const expectedIds = new Set(
    candidates.map(
      (candidate) =>
        candidate.candidateId
    )
  );

  const receivedIds =
    new Set<number>();

  for (const match of result.data) {
    if (
      !expectedIds.has(
        match.candidateId
      ) ||
      receivedIds.has(
        match.candidateId
      )
    ) {
      throw new BulkManagementError(
        "The database duplicate check returned inconsistent records.",

        "INTERNAL_ERROR"
      );
    }

    receivedIds.add(
      match.candidateId
    );
  }

  if (
    receivedIds.size !==
    expectedIds.size
  ) {
    throw new BulkManagementError(
      "The database duplicate check did not complete for every participant.",

      "INTERNAL_ERROR"
    );
  }

  return result.data;
}

export async function detectDatabaseDuplicates(
  participants: ValidatedImportParticipant[],

  context: ImportValidationContext,

  checker: DatabaseDuplicateChecker
): Promise<ImportDuplicateFinding[]> {
  const findings:
    ImportDuplicateFinding[] = [];

  const candidates =
    buildDuplicateCandidates(
      participants
    );

  const batches =
    splitIntoBatches(
      candidates,

      IMPORT_VALIDATION_LIMITS
        .DATABASE_QUERY_BATCH_SIZE
    );

  for (const batch of batches) {
    const response =
      await checker({
        stateId: context.stateId,

        editionId: context.editionId,

        candidates: batch,
      });

    const matches =
      validateBatchResponse(
        response,

        batch
      );

    for (const match of matches) {
      const participant =
        participants[
        match.candidateId - 1
        ];

      if (!participant) {
        throw new BulkManagementError(
          "A database duplicate result could not be associated with its participant.",

          "INTERNAL_ERROR"
        );
      }

      const baseIssue = {
        source: participant.source,

        participantRef:
          participant.participantRef,
      };

      if (match.admissionNumberExists) {
        findings.push({
          candidateId:
            match.candidateId,

          issue: {
            ...baseIssue,

            code: "DUPLICATE_ADMISSION_NUMBER",

            severity: "ERROR",

            message:
              "A participant with this school admission number is already registered for the championship edition.",

            field: "admissionNumber",
          },
        });
      }

      if (match.ninExists) {
        findings.push({
          candidateId:
            match.candidateId,

          issue: {
            ...baseIssue,

            code: "DUPLICATE_NIN",

            severity: "ERROR",

            message:
              "The supplied identity information conflicts with an existing participant record. Contact the authorized administrator for resolution.",

            field: "nin",
          },
        });
      }

      if (match.possibleIdentityMatch) {
        findings.push({
          candidateId:
            match.candidateId,

          issue: {
            ...baseIssue,

            code: "POSSIBLE_DUPLICATE_PARTICIPANT",

            severity: "WARNING",

            message:
              "An existing registration has matching names, school and date of birth. Manual review is required.",

            field: "personal",
          },
        });
      }
    }
  }

  return findings;
}
