
import type {
  Database,
} from "@/types/database.types";

import type {
  IMPORT_VALIDATION_ROW_STATUSES,

  IMPORT_VALIDATION_FAILURE_CODES,
} from "../constants/import-validation-persistence.constants";

export type PersistedValidationRowStatus =
  typeof IMPORT_VALIDATION_ROW_STATUSES[number];

export type ImportValidationFailureCode =
  typeof IMPORT_VALIDATION_FAILURE_CODES[number];

export type ImportValidationJob =
  Database["public"]["Tables"]["import_jobs"]["Row"];

export interface PersistedValidationIssue {
  code: string;

  severity: "ERROR" | "WARNING";
}

export interface PersistedValidationRow {
  rowNumber: number;

  participantRef: string | null;

  passportFilename: string | null;

  status: PersistedValidationRowStatus;

  requiresManualReview: boolean;

  issues: PersistedValidationIssue[];
}

export interface BeginImportValidationInput {
  jobId: string;

  totalRows: number;

  inputHash: string;
}

export interface SaveImportValidationRowsInput {
  jobId: string;

  validationRunId: string;

  rows: PersistedValidationRow[];
}

export interface CompleteImportValidationInput {
  jobId: string;

  validationRunId: string;
}

export interface FailImportValidationInput {
  jobId: string;

  validationRunId: string;

  reasonCode: ImportValidationFailureCode;
}

export interface ImportValidationSummary {
  totalParticipants: number;

  validParticipants: number;

  invalidParticipants: number;

  duplicateParticipants: number;

  participantsRequiringReview: number;

  readyParticipants: number;

  canProceedToRegistration: boolean;
}

export interface ImportValidationSession {
  jobId: string;

  validationRunId: string;

  totalRows: number;

  inputHash: string;
}
