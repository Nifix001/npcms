import type {
  ExportConfiguration,
} from "./export-configuration.types";

export type PdfPageOrientation =
  "portrait" | "landscape";

export type PdfReportCell =
  string | number;

export interface PdfExportRequest {
  configuration: ExportConfiguration;

  orientation: PdfPageOrientation;

  outstandingOnly: boolean;
}

export interface PdfReportMetric {
  label: string;

  value: string | number;
}

export interface PdfReportTable {
  title: string;

  headers: string[];

  rows: PdfReportCell[][];
}

export interface PdfReportDataset {
  reportName: string;

  editionName: string;

  stateName: string;

  generatedAt: string;

  totalRecords: number;

  metrics: PdfReportMetric[];

  tables: PdfReportTable[];

  notes: string[];
}

export interface GeneratedPdfExport {
  buffer: Buffer;

  fileName: string;

  contentType: "application/pdf";

  totalRecords: number;
}