
import type {
  ParticipantFormValues,
} from "@/features/participants/schemas/participant.schema";

export type ImportRowStatus =
  | "VALID"
  | "INVALID"
  | "DUPLICATE"
  | "IMPORTED"
  | "FAILED";

export type ImportJobStatus =
  | "COMPLETED"
  | "PARTIALLY_COMPLETED"
  | "FAILED";

export interface ImportRow {
  rowNumber: number;
  participantName: string;
  schoolName: string;
  stateId: string;

  status: ImportRowStatus;
  errors: string[];

  data: ParticipantFormValues | null;
  registrationId?: string;
}

export interface ImportJob {
  id: string;
  fileName: string;

  totalRows: number;
  successfulRows: number;
  failedRows: number;

  status: ImportJobStatus;

  stateId: string | null;

  importedBy: string;
  importedByName: string;
  importedAt: string;
}

export interface ImportResult {
  rows: ImportRow[];
  job: ImportJob;
}
