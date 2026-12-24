import "server-only";

import ExcelJS from "exceljs";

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
  formatNigeriaDateTime,
  createParticipantExportFileName,
} from "../utils/spreadsheet-safety";


const COLORS = {
  PRIMARY: "FF14532D",

  HEADER_TEXT: "FFFFFFFF",

  ALTERNATE_ROW: "FFF0FDF4",

  BORDER: "FFE2E8F0",
};


function styleHeader(
  row: ExcelJS.Row
) {
  row.height = 28;

  row.eachCell((cell) => {
    cell.font = {
      bold: true,

      color: {
        argb: COLORS.HEADER_TEXT,
      },
    };

    cell.fill = {
      type: "pattern",

      pattern: "solid",

      fgColor: {
        argb: COLORS.PRIMARY,
      },
    };

    cell.alignment = {
      vertical: "middle",

      horizontal: "left",
    };
  });
}


function styleDataRows(
  worksheet: ExcelJS.Worksheet
) {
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
                argb: COLORS.ALTERNATE_ROW,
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
}


export async function generateParticipantExcel(
  dataset: ParticipantExportDataset,

  request: ParticipantExportRequest
): Promise<GeneratedParticipantExport> {
  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "National Principal Cup Management System";

  workbook.created =
    new Date(dataset.generatedAt);


  // ================================================
  // 1. SUMMARY WORKSHEET
  // ================================================

  const summary =
    workbook.addWorksheet(
      "Report Summary"
    );

  summary.columns = [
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

  summary.addRows([
    [
      "Organization",
      "National Principal Cup Management System",
    ],
    [
      "Report",
      "Participant Registration Report",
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
      "Total Participants",
      dataset.participants.length,
    ],
    [
      "Generated At (WAT)",
      formatNigeriaDateTime(
        dataset.generatedAt
      ),
    ],
    [
      "Classification",
      "Confidential - Authorized Administrative Use",
    ],
  ]);

  styleHeader(summary.getRow(1));

  styleDataRows(summary);


  // ================================================
  // 2. PARTICIPANTS WORKSHEET
  // ================================================

  const participants =
    workbook.addWorksheet(
      "Participants",
      {
        views: [
          {
            state: "frozen",

            ySplit: 1,
          },
        ],
      }
    );

  const selectedColumns =
    PARTICIPANT_EXPORT_COLUMNS.filter(
      (column) =>
        request.columns.includes(
          column.key
        )
    );

  participants.columns =
    selectedColumns.map(
      (column) => ({
        header: column.label,

        key: column.key,

        width: column.width,
      })
    );

  for (const participant of dataset.participants) {
    participants.addRow(
      selectedColumns.map(
        (column) =>
          sanitizeSpreadsheetValue(
            participant[column.key]
          )
      )
    );
  }

  participants.autoFilter = {
    from: {
      row: 1,
      column: 1,
    },

    to: {
      row: Math.max(
        1,
        participants.rowCount
      ),

      column:
        selectedColumns.length,
    },
  };

  styleHeader(
    participants.getRow(1)
  );

  styleDataRows(participants);


  // ================================================
  // 3. SPORT ENTRIES WORKSHEET
  // ================================================

  if (request.includeSportEntries) {
    const sportEntries =
      workbook.addWorksheet(
        "Sport Entries",
        {
          views: [
            {
              state: "frozen",
              ySplit: 1,
            },
          ],
        }
      );

    sportEntries.columns = [
      {
        header: "Registration ID",

        key: "registrationId",

        width: 28,
      },
      {
        header: "Sport",

        key: "sport",

        width: 30,
      },
      {
        header: "Championship Event",

        key: "event",

        width: 40,
      },
    ];

    for (const entry of dataset.sportEntries) {
      sportEntries.addRow([
        sanitizeSpreadsheetValue(
          entry.registrationId
        ),

        sanitizeSpreadsheetValue(
          entry.sport
        ),

        sanitizeSpreadsheetValue(
          entry.event
        ),
      ]);
    }

    sportEntries.autoFilter = {
      from: {
        row: 1,
        column: 1,
      },

      to: {
        row: Math.max(
          1,
          sportEntries.rowCount
        ),

        column: 3,
      },
    };

    styleHeader(
      sportEntries.getRow(1)
    );

    styleDataRows(sportEntries);
  }


  // ================================================
  // 4. GENERATE FILE
  // ================================================

  const output =
    await workbook.xlsx.writeBuffer();

  return {
    buffer: Buffer.from(output),

    fileName:
      createParticipantExportFileName(
        "XLSX"
      ),

    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

    totalRecords:
      dataset.participants.length,
  };
}