import type {
  ExportJobStatus,
  ExportReportType,
  ExportFileFormat,
} from "./export-job.types";

export interface ExportOverviewStatistics {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  cancelled: number;
  expired: number;
}

export interface RecentExportJob {
  id: string;
  report_type: ExportReportType;
  file_format: ExportFileFormat;
  status: ExportJobStatus;
  total_records: number;
  created_at: string;
  expires_at: string | null;
}

export interface ExportOverview {
  statistics: ExportOverviewStatistics;
  recentJobs: RecentExportJob[];
  generatedAt: string;
}