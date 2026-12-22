import type {
  ImportValidationSummary,
  PersistedValidationRowStatus,
} from "./import-validation-persistence.types";
import type { ImportValidationIssue } from "./import-validation.types";

// Deliberately no registrationData, NIN, input hash, or biometric data.
export interface ImportValidationPreviewRow {
  rowNumber: number;
  participantRef: string;
  schoolName: string | null;
  status: PersistedValidationRowStatus;
  requiresManualReview: boolean;
  issueCount: number;
  issues: Pick<ImportValidationIssue, "code" | "severity" | "message" | "source">[];
}

export interface ImportValidationRunResult {
  jobId: string;
  stateId: string;
  editionId: string;
  jobStatus: "READY" | "FAILED";
  validatedAt: string;
  summary: ImportValidationSummary;
  rows: ImportValidationPreviewRow[];
}
