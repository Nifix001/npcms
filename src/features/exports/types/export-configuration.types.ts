import type {
  ExportReportType,
  ExportFileFormat,
} from "./export-job.types";

export type ExportGender =
  | "MALE"
  | "FEMALE";

export type ExportVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export type ExportBiometricStatus =
  | "ENROLLED"
  | "NOT_ENROLLED"
  | "EXEMPTED";

export interface ExportRecordFilters {
  schoolId?: string;

  sportId?: string;

  eventId?: string;

  gender?: ExportGender;

  verificationStatus?:
    ExportVerificationStatus;

  biometricStatus?:
    ExportBiometricStatus;

  dateFrom?: string;

  dateTo?: string;
}

export interface ExportConfiguration {
  editionId: string;

  stateId: string | null;

  reportType: ExportReportType;

  fileFormat: ExportFileFormat;

  filters: ExportRecordFilters;
}

export interface ExportOption {
  id: string;

  label: string;
}

export interface ExportEditionOption
  extends ExportOption {
  isCurrent: boolean;
}

export interface ExportEventOption
  extends ExportOption {
  sportId: string;

  editionId: string;
}

export interface ExportConfigurationOptions {
  editions: ExportEditionOption[];

  states: ExportOption[];

  sports: ExportOption[];

  assignedStateId: string | null;

  canExportNationally: boolean;
}

export interface ExportDependentOptions {
  schools: ExportOption[];

  events: ExportEventOption[];
}

export const PARTICIPANT_FILTER_REPORTS:
  readonly ExportReportType[] = [
    "PARTICIPANTS",
    "VERIFICATION",
    "BIOMETRIC_COMPLIANCE",
    "DOCUMENT_COMPLIANCE",
  ];