import type {
  BULK_REGISTRATION_FINAL_STATUSES,
} from "../constants/bulk-registration.constants";

import type {
  ImportValidationRunInput,
} from "../schemas/import-validation-run.schema";

import type {
  RegisterParticipantRpcArgs,
} from "../utils/build-registration-payload";

export type BulkRegistrationFinalStatus =
  (typeof BULK_REGISTRATION_FINAL_STATUSES)[number];

export interface BulkRegistrationRequest {
  jobId: string;

  input: ImportValidationRunInput;
}

export interface BulkRegistrationDatabaseRow {
  rowNumber: number;

  participantRef: string;

  passportFilename: string | null;

  schoolId: string;

  personal: RegisterParticipantRpcArgs["p_personal"];

  sports: RegisterParticipantRpcArgs["p_sports"];
}

export interface BulkRegistrationResult {
  jobId: string;

  status: BulkRegistrationFinalStatus;

  totalParticipants: number;

  importedParticipants: number;

  failedParticipants: number;

  skippedParticipants: number;
}