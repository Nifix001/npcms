
import "server-only";

import type {
  ResolvedImportParticipant,
  ImportValidationIssue,
} from "../types/import-validation.types";

import type {
  ValidatedImportParticipant,
  ValidatedRegistrationData,
} from "../types/validated-registration.types";

import {
  validateImportPersonalInformation,
} from "./import-personal-validator.service";

import {
  validateImportSportEntries,
} from "./import-sport-validator.service";

import {
  validatePassportFilename,
} from "../utils/passport-filename";

export function validateResolvedImportParticipant(
  participant: ResolvedImportParticipant
): ValidatedImportParticipant {
  const issues: ImportValidationIssue[] = [
    ...participant.issues,
  ];

  const personalResult =
    validateImportPersonalInformation(
      participant
    );

  const sportResult =
    validateImportSportEntries(
      participant
    );

  issues.push(
    ...personalResult.issues,

    ...sportResult.issues
  );

  const passportResult =
    validatePassportFilename(
      participant.input.passportFilename
    );

  let passportFilename: string | null =
    null;

  let passportMatchingKey: string | null =
    null;

  if (!passportResult.valid) {
    issues.push({
      code: "INVALID_PASSPORT_FILENAME",

      severity: "ERROR",

      message: passportResult.error,

      source: {
        ...participant.input.source,

        column: "Passport Filename",
      },

      participantRef:
        participant.input.participantRef,

      field: "passportFilename",
    });
  } else {
    passportFilename =
      passportResult.filename;

    passportMatchingKey =
      passportResult.matchingKey;
  }

  const hasErrors = issues.some(
    (issue) =>
      issue.severity === "ERROR"
  );

  let registrationData:
    ValidatedRegistrationData | null =
    null;

  if (
    !hasErrors &&
    participant.schoolId &&
    personalResult.personal &&
    personalResult.measurements &&
    sportResult.entries.length > 0
  ) {
    registrationData = {
      stateId: participant.stateId,

      editionId: participant.editionId,

      schoolId: participant.schoolId,

      personal: personalResult.personal,

      measurements:
        personalResult.measurements,

      sports: sportResult.entries,
    };
  }

  const participantName = [
    participant.input.personal.surname,

    participant.input.personal.firstName,

    participant.input.personal.otherNames,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    participantRef:
      participant.input.participantRef,

    source: participant.input.source,

    status: registrationData
      ? "VALID"
      : "INVALID",

    schoolName:
      participant.school?.name ?? null,

    participantName,

    passportFilename,

    passportMatchingKey,

    registrationData,

    issues,
  };
}

export function validateResolvedImportParticipants(
  participants: ResolvedImportParticipant[]
): ValidatedImportParticipant[] {
  return participants.map(
    validateResolvedImportParticipant
  );
}
