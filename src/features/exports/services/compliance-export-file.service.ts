import "server-only";

import ExcelJS from "exceljs";

import Papa from "papaparse";

import {
  COMPLIANCE_REPORT_COLUMNS,
} from "../constants/compliance-export.constants";

import {
  sanitizeSpreadsheetValue,
  formatExportStatus,
  formatNigeriaDateTime,
} from "../utils/spreadsheet-safety";

import type {
  ComplianceExportDataset,
  ComplianceExportFormat,
  ComplianceReportType,
  ParticipantComplianceRow,
  GeneratedComplianceExport,
} from "../types/compliance-export.types";

type ReportCell =
  string | number;

function createFileName(
  dataset: ComplianceExportDataset,
  format: ComplianceExportFormat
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

function buildReportRow(
  row: ParticipantComplianceRow,
  reportType: ComplianceReportType
): ReportCell[] {
  const base: ReportCell[] = [
    row.registrationId,

    row.surname,

    row.firstName,

    row.state,

    row.school,
  ];

  switch (reportType) {
    case "VERIFICATION":
      return [
        ...base,

        formatExportStatus(
          row.verificationStatus
        ),

        formatExportStatus(
          row.biometricStatus
        ),

        formatExportStatus(
          row.passportStatus
        ),

        formatExportStatus(
          row.signedFormStatus
        ),

        row.missingDocuments.join("; ") ||
          "None",
      ];

    case "BIOMETRIC_COMPLIANCE":
      return [
        ...base,

        formatExportStatus(
          row.biometricStatus
        ),

        formatExportStatus(
          row.verificationStatus
        ),
      ];

    case "DOCUMENT_COMPLIANCE":
      return [
        ...base,

        formatExportStatus(
          row.passportStatus
        ),

        formatExportStatus(
          row.signedFormStatus
        ),

        row.missingDocuments.join("; ") ||
          "None",

        formatExportStatus(
          row.verificationStatus
        ),
      ];
  }
}

function styleWorksheet(
  worksheet: ExcelJS.Worksheet
) {
  const header =
    worksheet.getRow(1);

  header.height = 30;

  header.eachCell((cell) => {
    cell.font = {
      bold: true,

      color: {
        argb: "FFFFFFFF",
      },
    };

    cell.fill = {
      type: "pattern",

      pattern: "solid",

      fgColor: {
        argb: "FF14532D",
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
                argb: "FFF0FDF4",
              },
            };
          }

          const value =
            String(cell.value ?? "");

          if (
            [
              "Missing",
              "Rejected",
            ].includes(value)
          ) {
            cell.font = {
              color: {
                argb: "FFB91C1C",
              },
            };
          }

          if (
            [
              "Available",
              "Verified",
            ].includes(value)
          ) {
            cell.font = {
              color: {
                argb: "FF15803D",
              },
            };
          }

          cell.border = {
            bottom: {
              style: "hair",

              color: {
                argb: "FFE2E8F0",
              },
            },
          };
        }
      );
    }
  );
}

function createSummaryRows(
  dataset: ComplianceExportDataset
): ReportCell[][] {
  const summary = dataset.summary;

  const rows: ReportCell[][] = [
    [
      "Report",
      dataset.reportName,
    ],
    [
      "Championship",
      dataset.editionName,
    ],
    [
      "State Scope",
      dataset.stateName,
    ],
    [
      "Generated At (WAT)",
      formatNigeriaDateTime(
        dataset.generatedAt
      ),
    ],
    [
      "Total Scoped Participants",
      summary.totalParticipants,
    ],
    [
      "Participants Included in Report",
      dataset.rows.length,
    ],
    [
      "Outstanding Only",
      dataset.outstandingOnly
        ? "Yes"
        : "No",
    ],
    [
      "Verified Participants",
      summary.verifiedParticipants,
    ],
    [
      "Participants Not Verified",
      summary.participantsNotVerified,
    ],
    [
      "Verification Rate (%)",
      summary.verificationRate,
    ],
  ];

  if (
    dataset.reportType !==
    "BIOMETRIC_COMPLIANCE"
  ) {
    rows.push(
      [
        "Passport Available",
        summary.passportAvailable,
      ],
      [
        "Passport Missing",
        summary.passportMissing,
      ],
      [
        "Signed Form Available",
        summary.signedFormAvailable,
      ],
      [
        "Signed Form Missing",
        summary.signedFormMissing,
      ],
      [
        "Participants With Missing Documents",
        summary.participantsWithMissingDocuments,
      ],
      [
        "Participants With Complete Documents",
        summary.participantsWithCompleteDocuments,
      ],
      [
        "Document Completion Rate (%)",
        summary.documentCompletionRate,
      ]
    );
  }

  rows.push([
    "Classification",
    "Confidential - Authorized Administrative Use",
  ]);

  return rows;
}

export async function generateComplianceExcel(
  dataset: ComplianceExportDataset
): Promise<GeneratedComplianceExport> {
  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "National Principal Cup Management System";

  workbook.created =
    new Date(dataset.generatedAt);

  // ==========================================
  // 1. COMPLIANCE SUMMARY
  // ==========================================

  const summary =
    workbook.addWorksheet(
      "Compliance Summary"
    );

  summary.columns = [
    {
      header: "Metric",

      key: "metric",

      width: 45,
    },
    {
      header: "Value",

      key: "value",

      width: 65,
    },
  ];

  for (const row of createSummaryRows(
    dataset
  )) {
    summary.addRow(
      row.map(
        sanitizeSpreadsheetValue
      )
    );
  }

  styleWorksheet(summary);

  // ==========================================
  // 2. PARTICIPANT COMPLIANCE
  // ==========================================

  const participants =
    workbook.addWorksheet(
      "Participant Compliance",
      {
        views: [
          {
            state: "frozen",

            ySplit: 1,
          },
        ],
      }
    );

  const headers =
    COMPLIANCE_REPORT_COLUMNS[
      dataset.reportType
    ];

  participants.columns =
    headers.map(
      (header, index) => ({
        header,

        key: `column_${index}`,

        width: Math.max(
          20,
          header.length + 5
        ),
      })
    );

  for (const row of dataset.rows) {
    participants.addRow(
      buildReportRow(
        row,
        dataset.reportType
      ).map(
        sanitizeSpreadsheetValue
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
        participants.rowCount,
        1
      ),

      column: headers.length,
    },
  };

  styleWorksheet(participants);

  // ==========================================
  // 3. VERIFICATION STATUS DISTRIBUTION
  // ==========================================

  const verification =
    workbook.addWorksheet(
      "Verification Distribution"
    );

  verification.columns = [
    {
      header: "Verification Status",

      key: "status",

      width: 35,
    },
    {
      header: "Participants",

      key: "count",

      width: 20,
    },
  ];

  for (
    const [status, count] of Object.entries(
      dataset.summary.verificationStatusCounts
    )
  ) {
    verification.addRow([
      sanitizeSpreadsheetValue(
        formatExportStatus(status)
      ),

      count,
    ]);
  }

  styleWorksheet(verification);

  // ==========================================
  // 4. BIOMETRIC STATUS DISTRIBUTION
  // ==========================================

  if (
    dataset.reportType !==
    "DOCUMENT_COMPLIANCE"
  ) {
    const biometrics =
      workbook.addWorksheet(
        "Biometric Distribution"
      );

    biometrics.columns = [
      {
        header: "Biometric Status",

        key: "status",

        width: 35,
      },
      {
        header: "Participants",

        key: "count",

        width: 20,
      },
    ];

    for (
      const [status, count] of Object.entries(
        dataset.summary.biometricStatusCounts
      )
    ) {
      biometrics.addRow([
        sanitizeSpreadsheetValue(
          formatExportStatus(status)
        ),

        count,
      ]);
    }

    styleWorksheet(biometrics);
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

    totalRecords:
      dataset.rows.length,
  };
}

export function generateComplianceCsv(
  dataset: ComplianceExportDataset
): GeneratedComplianceExport {
  const headers =
    COMPLIANCE_REPORT_COLUMNS[
      dataset.reportType
    ];

  const csv = Papa.unparse(
    {
      fields: [...headers],

      data: dataset.rows.map(
        (row) =>
          buildReportRow(
            row,
            dataset.reportType
          ).map(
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

    totalRecords:
      dataset.rows.length,
  };
}