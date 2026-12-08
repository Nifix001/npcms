export type ExportFormat = "XLSX" | "CSV";

export type ExportCategory =
  | "PARTICIPANTS"
  | "SCHOOLS"
  | "VERIFICATION"
  | "BIOMETRICS";

export type ExportStatus =
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface ExportFilters {
  stateId: string;
  schoolId: string;
  verificationStatus: string;
  biometricStatus: string;
  search: string;
}

export interface ExportColumn {
  key: string;
  label: string;
  width: number;
  defaultSelected: boolean;
}

export interface ExportJob {
  id: string;
  fileName: string;
  category: ExportCategory;
  format: ExportFormat;
  filters: ExportFilters;
  columns: string[];
  totalRecords: number;
  status: ExportStatus;
  stateId: string | null;
  exportedBy: string;
  exportedByName: string;
  exportedAt: string;
  error?: string;
}

export type ExportCell =
  | string
  | number
  | boolean
  | null;

export type ExportRow = Record<string, ExportCell>;

export const DEFAULT_EXPORT_FILTERS: ExportFilters = {
  stateId: "all",
  schoolId: "all",
  verificationStatus: "all",
  biometricStatus: "all",
  search: "",
};