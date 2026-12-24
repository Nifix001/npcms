import "server-only";

import Papa from "papaparse";

import {
  PARTICIPANT_EXPORT_COLUMNS,
} from "../constants/participant-export.constants";

import type {
  ParticipantExportRequest,
  ParticipantExportDataset,
  GeneratedParticipantExport,
} from "../types/participant-export.types";

import {
  sanitizeSpreadsheetValue,
  createParticipantExportFileName,
} from "../utils/spreadsheet-safety";


export function generateParticipantCsv(
  dataset: ParticipantExportDataset,

  request: ParticipantExportRequest
): GeneratedParticipantExport {
  const columns =
    PARTICIPANT_EXPORT_COLUMNS.filter(
      (column) =>
        request.columns.includes(
          column.key
        )
    );

  const csv = Papa.unparse(
    {
      fields: columns.map(
        (column) => column.label
      ),

      data: dataset.participants.map(
        (participant) =>
          columns.map(
            (column) =>
              sanitizeSpreadsheetValue(
                participant[column.key]
              )
          )
      ),
    },
    {
      header: true,

      delimiter: ",",

      newline: "\r\n",

      quotes: true,

      escapeFormulae: true,
    }
  );

  // UTF-8 BOM improves compatibility with Excel.

  const buffer = Buffer.from(
    "\uFEFF" + csv,
    "utf-8"
  );

  return {
    buffer,

    fileName:
      createParticipantExportFileName(
        "CSV"
      ),

    contentType:
      "text/csv; charset=utf-8",

    totalRecords:
      dataset.participants.length,
  };
}