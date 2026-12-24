import "server-only";

import ExcelJS from "exceljs";
import Papa from "papaparse";

import {
  sanitizeSpreadsheetValue,
  formatNigeriaDateTime,
} from "../utils/spreadsheet-safety";

import type {
  AggregateExportDataset,
  AggregateExportFormat,
  AggregateReportSheet,
  GeneratedAggregateExport,
} from "../types/aggregate-export.types";

const COLORS = {
  HEADER: "FF14532D",
  WHITE: "FFFFFFFF",
  ALTERNATE: "FFF0FDF4",
  BORDER: "FFE2E8F0",
};

function createFileName(
  dataset: AggregateExportDataset,
  format: AggregateExportFormat
): string {
  const timestamp =
    new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

  return [
    "NPCMS",
    dataset.reportType,
    timestamp,
  ].join("_") +
    `.${format.toLowerCase()}`;
}

function styleWorksheet(
  worksheet: ExcelJS.Worksheet
) {
  const header = worksheet.getRow(1);

  header.height = 30;

  header.eachCell((cell) => {
    cell.font = {
      bold: true,

      color: {
        argb: COLORS.WHITE,
      },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",

      fgColor: {
        argb: COLORS.HEADER,
      },
    };

    cell.alignment = {
      vertical: "middle",
      wrapText: true,
    };
  });

  worksheet.eachRow(
    (row, rowNumber) => {
      if (rowNumber === 1) {
        return;
      }

      row.alignment = {
        vertical: "middle",
        wrapText: true,
      };

      row.eachCell(
        { includeEmpty: true },

        (cell) => {
          if (rowNumber % 2 === 0) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",

              fgColor: {
                argb: COLORS.ALTERNATE,
              },
            };
          }

          cell.border = {
            bottom: {
              style: "hair",

              color: {
                argb: COLORS.BORDER,
              },
            },
          };
        }
      );
    }
  );

  worksheet.columns.forEach((column) => {
    const headerText = String(
      column.header ?? ""
    );

    column.width = Math.min(
      45,
      Math.max(
        16,
        headerText.length + 4
      )
    );
  });
}

function addReportSheet(
  workbook: ExcelJS.Workbook,
  sheet: AggregateReportSheet
) {
  const worksheet =
    workbook.addWorksheet(
      sheet.name,
      {
        views: [
          {
            state: "frozen",
            ySplit: 1,
          },
        ],
      }
    );

  worksheet.columns =
    sheet.headers.map(
      (header, index) => ({
        header,
        key: `column_${index}`,
        width: 20,
      })
    );

  for (const row of sheet.rows) {
    worksheet.addRow(
      row.map(
        sanitizeSpreadsheetValue
      )
    );
  }

  worksheet.autoFilter = {
    from: {
      row: 1,
      column: 1,
    },

    to: {
      row: Math.max(
        worksheet.rowCount,
        1
      ),

      column:
        sheet.headers.length,
    },
  };

  styleWorksheet(worksheet);

  sheet.headers.forEach(
    (header, index) => {
      if (header.includes("Rate (%)")) {
        worksheet.getColumn(
          index + 1
        ).numFmt = '0.00"%"';
      }
    }
  );
}

export async function generateAggregateExcel(
  dataset: AggregateExportDataset
): Promise<GeneratedAggregateExport> {
  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "National Principal Cup Management System";

  workbook.created =
    new Date(dataset.generatedAt);

  const metadata =
    workbook.addWorksheet(
      "Report Information"
    );

  metadata.columns = [
    {
      header: "Report Information",
      key: "label",
      width: 32,
    },
    {
      header: "Details",
      key: "value",
      width: 65,
    },
  ];

  metadata.addRows([
    [
      "Organization",
      "National Principal Cup Management System",
    ],
    [
      "Report",
      dataset.reportName,
    ],
    [
      "Championship",
      sanitizeSpreadsheetValue(
        dataset.editionName
      ),
    ],
    [
      "State Scope",
      sanitizeSpreadsheetValue(
        dataset.stateName
      ),
    ],
    [
      "Total Unique Participants",
      dataset.totalParticipants,
    ],
    [
      "Generated At (WAT)",
      formatNigeriaDateTime(
        dataset.generatedAt
      ),
    ],
    [
      "Classification",
      "Internal Administrative Use",
    ],
    [
      "Counting Method",
      "Unique participants are counted once per applicable reporting group.",
    ],
    [
      "Archived Participants",
      "Excluded",
    ],
  ]);

  styleWorksheet(metadata);

  metadata.getColumn(1).width = 32;
  metadata.getColumn(2).width = 65;

  for (const sheet of dataset.sheets) {
    addReportSheet(
      workbook,
      sheet
    );
  }

  const output =
    await workbook.xlsx.writeBuffer();

  return {
    buffer: Buffer.from(output),

    fileName:
      createFileName(
        dataset,
        "XLSX"
      ),

    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    totalRows:
      dataset.totalRows,
  };
}

export function generateAggregateCsv(
  dataset: AggregateExportDataset
): GeneratedAggregateExport {
  const sheet = dataset.sheets[0];

  if (!sheet) {
    throw new Error(
      "No report worksheet available."
    );
  }

  const csv = Papa.unparse(
    {
      fields: sheet.headers,

      data: sheet.rows.map(
        (row) =>
          row.map(
            sanitizeSpreadsheetValue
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

  return {
    buffer: Buffer.from(
      "\uFEFF" + csv,
      "utf-8"
    ),

    fileName:
      createFileName(
        dataset,
        "CSV"
      ),

    contentType:
      "text/csv; charset=utf-8",

    totalRows:
      sheet.rows.length,
  };
}