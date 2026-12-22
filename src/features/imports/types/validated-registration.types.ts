
import type {
  ImportValidationIssue,
  ImportValidationStatus,
} from "./import-validation.types";

import type {
  ImportSourceLocation,
} from "./import-parser.types";

import type {
  Database,
} from "@/types/database.types";

type PublicEnums = Database["public"]["Enums"];

export interface ValidatedPersonalInformation {
  surname: string;
  firstName: string;
  otherNames: string;
  nickname: string;
  dateOfBirth: string;
  gender: PublicEnums["participant_gender"];
  nationality: string;
  placeOfBirth: string;
  nin: string;
  email: string;
  phone: string;
  admissionNumber: string;
  yearAdmitted: string;
  hobbies: string;
}

export interface ValidatedMeasurements {
  height: string;
  weight: string;
  shoeSize: string;
  shirtSize: PublicEnums["shirt_size"] | "";
}

export type ValidatedAttributeValue =
  | string
  | number
  | boolean;

export interface ValidatedSportEntry {
  sportId: string;
  eventId: string | null;

  attributes: Record<
    string,
    ValidatedAttributeValue
  >;
}

export interface ValidatedRegistrationData {
  stateId: string;
  editionId: string;
  schoolId: string;

  personal: ValidatedPersonalInformation;

  measurements: ValidatedMeasurements;

  sports: ValidatedSportEntry[];
}

export interface ValidatedImportParticipant {
  participantRef: string;

  source: ImportSourceLocation;

  status: ImportValidationStatus;

  schoolName: string | null;

  participantName: string;

  passportFilename: string | null;

  passportMatchingKey: string | null;

  registrationData:
    ValidatedRegistrationData | null;

  issues: ImportValidationIssue[];
}

export interface PersonalValidationResult {
  personal:
    ValidatedPersonalInformation | null;

  measurements:
    ValidatedMeasurements | null;

  issues: ImportValidationIssue[];
}

export interface SportValidationResult {
  entries: ValidatedSportEntry[];

  issues: ImportValidationIssue[];
}
