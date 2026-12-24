import type {
  ExportConfiguration,
} from "./export-configuration.types";

import type {
  ParticipantExportColumnKey,
} from "../constants/participant-export.constants";

import type {
  PdfPageOrientation,
} from "./pdf-export.types";

export interface SecureExportOptions {
  columns?: ParticipantExportColumnKey[];

  includeSportEntries?: boolean;

  outstandingOnly?: boolean;

  orientation?: PdfPageOrientation;
}

export interface SecureExportRequest {
  requestId: string;

  configuration: ExportConfiguration;

  options: SecureExportOptions;
}

export interface SecureExportResult {
  jobId: string;

  status: "COMPLETED";

  fileName: string;

  totalRecords: number;

  expiresAt: string;
}

export interface SecureExportDownload {
  url: string;

  fileName: string;

  expiresIn: number;
}

export interface GeneratedExportFile {
  buffer: Buffer;

  fileName: string;

  contentType: string;

  totalRecords: number;
}