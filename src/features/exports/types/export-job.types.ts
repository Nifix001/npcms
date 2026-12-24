import type {
  Database,
} from "@/types/database.types";

import type {
  ExportRecordFilters,
} from "./export-configuration.types";

export type ExportReportType =
  Database["public"]["Enums"]["export_report_type"];

export type ExportFileFormat =
  Database["public"]["Enums"]["export_file_format"];

export type ExportJobStatus =
  Database["public"]["Enums"]["export_job_status"];

export type ExportJob =
  Database["public"]["Tables"]["export_jobs"]["Row"];

export interface CreateExportJobInput {
  requestId: string;

  editionId: string;

  stateId: string | null;

  reportType: ExportReportType;

  fileFormat: ExportFileFormat;

  filters: ExportRecordFilters;
}

export interface ExportJobFilters {
  status?: ExportJobStatus;
  reportType?: ExportReportType;
  page?: number;
  pageSize?: number;
}

export interface ExportJobHistoryItem {
  id: string;
  edition_id: string;
  state_id: string | null;
  report_type: ExportReportType;
  file_format: ExportFileFormat;
  status: ExportJobStatus;
  total_records: number;
  file_name: string | null;
  file_size_bytes: number | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  expires_at: string | null;
}

export interface ExportJobHistoryResult {
  data: ExportJobHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ExportCentrePermissions {
  canCreate: boolean;
  canExportNationally: boolean;
}