import type {
  AGGREGATE_REPORT_TYPES,
  AGGREGATE_EXPORT_FORMATS,
} from "../constants/aggregate-export.constants";

import type {
  ExportConfiguration,
} from "./export-configuration.types";

export type AggregateReportType =
  (typeof AGGREGATE_REPORT_TYPES)[number];

export type AggregateExportFormat =
  (typeof AGGREGATE_EXPORT_FORMATS)[number];

export type AggregateCell =
  string | number;

export interface AggregateExportRequest {
  configuration: ExportConfiguration & {
    reportType: AggregateReportType;
    fileFormat: AggregateExportFormat;
  };
}

export interface ParticipationStatistics {
  totalParticipants: number;

  male: number;

  female: number;

  verified: number;

  pending: number;

  rejected: number;

  otherVerificationStatus: number;

  biometricEnrolled: number;

  biometricExempted: number;

  biometricOutstanding: number;

  verificationRate: number;
}

export interface AggregateReportSheet {
  name: string;

  headers: string[];

  rows: AggregateCell[][];
}

export interface AggregateExportDataset {
  reportType: AggregateReportType;

  reportName: string;

  editionName: string;

  stateName: string;

  generatedAt: string;

  totalParticipants: number;

  totalRows: number;

  sheets: AggregateReportSheet[];
}

export interface GeneratedAggregateExport {
  buffer: Buffer;

  fileName: string;

  contentType: string;

  totalRows: number;
}