import type {
  ParticipantExportColumnKey,
} from "../constants/participant-export.constants";

import type {
  ExportConfiguration,
} from "./export-configuration.types";

export type ParticipantExportFormat =
  "XLSX" | "CSV";

export interface ParticipantExportRequest {
  configuration: ExportConfiguration & {
    reportType: "PARTICIPANTS";
    fileFormat: ParticipantExportFormat;
  };

  columns: ParticipantExportColumnKey[];

  includeSportEntries: boolean;
}

export type ParticipantExportRow = Record<
  ParticipantExportColumnKey,
  string | number
>;

export interface ParticipantSportExportRow {
  registrationId: string;

  sport: string;

  event: string;
}

export interface ParticipantExportDataset {
  editionName: string;

  stateName: string;

  generatedAt: string;

  participants: ParticipantExportRow[];

  sportEntries: ParticipantSportExportRow[];
}

export interface GeneratedParticipantExport {
  buffer: Buffer;

  fileName: string;

  contentType: string;

  totalRecords: number;
}