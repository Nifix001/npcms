
import "server-only";

import type {
  Database,
} from "@/types/database.types";

import type {
  ValidatedImportParticipant,
} from "../types/validated-registration.types";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

export type RegisterParticipantRpcArgs =
  Database["public"]["Functions"][
  "register_participant"
  ]["Args"];

export function buildRegistrationPayload(
  participant: ValidatedImportParticipant
): RegisterParticipantRpcArgs {
  if (
    participant.status !== "VALID" ||
    !participant.registrationData ||
    participant.issues.some(
      (issue) =>
        issue.severity === "ERROR" ||
        issue.code ===
        "POSSIBLE_DUPLICATE_PARTICIPANT" ||
        issue.code ===
        "AGE_ELIGIBILITY_UNCONFIRMED"
    )
  ) {
    throw new BulkManagementError(
      "This participant has unresolved validation issues or requires manual eligibility review.",

      "VALIDATION_ERROR"
    );
  }

  const data =
    participant.registrationData;

  return {
    p_edition_id: data.editionId,

    p_state_id: data.stateId,

    p_school_id: data.schoolId,

    p_personal: {
      surname: data.personal.surname,

      firstName: data.personal.firstName,

      otherNames: data.personal.otherNames,

      nickname: data.personal.nickname,

      dateOfBirth: data.personal.dateOfBirth,

      gender: data.personal.gender,

      nationality: data.personal.nationality,

      placeOfBirth: data.personal.placeOfBirth,

      nin: data.personal.nin,

      email: data.personal.email,

      phone: data.personal.phone,

      admissionNumber:
        data.personal.admissionNumber,

      yearAdmitted:
        data.personal.yearAdmitted,

      hobbies: data.personal.hobbies,
    },

    p_sports: {
      measurements: {
        height: data.measurements.height,

        weight: data.measurements.weight,

        shoeSize: data.measurements.shoeSize,

        shirtSize: data.measurements.shirtSize,
      },

      entries: data.sports.map(
        (entry) => ({
          sportId: entry.sportId,

          eventId: entry.eventId,

          attributes: entry.attributes,
        })
      ),
    },
  };
}
