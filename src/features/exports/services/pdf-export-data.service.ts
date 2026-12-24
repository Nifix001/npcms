import "server-only";

import {
  AGGREGATE_REPORT_TYPES,
} from "../constants/aggregate-export.constants";

import {
  COMPLIANCE_REPORT_TYPES,
} from "../constants/compliance-export.constants";

import {
  getAggregateExportData,
} from "./aggregate-export-data.service";

import {
  getComplianceExportData,
} from "./compliance-export-data.service";

import {
  validateExportConfiguration,
} from "./export-configuration.service";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  AggregateReportType,
} from "../types/aggregate-export.types";

import type {
  ComplianceReportType,
  ParticipantComplianceRow,
} from "../types/compliance-export.types";

import type {
  PdfExportRequest,
  PdfReportDataset,
  PdfReportTable,
  PdfReportMetric,
} from "../types/pdf-export.types";

function createComplianceTable(
  rows: ParticipantComplianceRow[],

  reportType: string
): PdfReportTable {
  const baseHeaders = [
    "Registration ID",
    "Surname",
    "First Name",
    "State",
    "School",
  ];

  const baseRow = (
    row: ParticipantComplianceRow
  ) => [
    row.registrationId,
    row.surname,
    row.firstName,
    row.state,
    row.school,
  ];

  if (reportType === "PARTICIPANTS") {
    return {
      title: "Participant Registration List",

      headers: [
        ...baseHeaders,
        "Verification",
      ],

      rows: rows.map((row) => [
        ...baseRow(row),
        row.verificationStatus,
      ]),
    };
  }

  if (
    reportType === "BIOMETRIC_COMPLIANCE"
  ) {
    return {
      title: "Biometric Compliance",

      headers: [
        ...baseHeaders,
        "Biometric Status",
        "Verification",
      ],

      rows: rows.map((row) => [
        ...baseRow(row),
        row.biometricStatus,
        row.verificationStatus,
      ]),
    };
  }

  if (
    reportType === "DOCUMENT_COMPLIANCE"
  ) {
    return {
      title: "Registration Document Compliance",

      headers: [
        ...baseHeaders,
        "Passport",
        "Signed Form",
        "Missing Documents",
      ],

      rows: rows.map((row) => [
        ...baseRow(row),
        row.passportStatus,
        row.signedFormStatus,
        row.missingDocuments.join("; ") ||
          "None",
      ]),
    };
  }

  return {
    title: "Participant Verification",

    headers: [
      ...baseHeaders,
      "Verification",
      "Biometric Status",
      "Passport",
      "Signed Form",
    ],

    rows: rows.map((row) => [
      ...baseRow(row),
      row.verificationStatus,
      row.biometricStatus,
      row.passportStatus,
      row.signedFormStatus,
    ]),
  };
}

export async function getPdfExportData(
  request: PdfExportRequest
): Promise<PdfReportDataset> {
  const configuration =
    await validateExportConfiguration(
      request.configuration
    );

  const reportType =
    configuration.reportType;

  const isAggregate =
    AGGREGATE_REPORT_TYPES.some(
      (type) => type === reportType
    );

  // ==========================================
  // AGGREGATE REPORTS
  // ==========================================

  if (isAggregate) {
    const dataset =
      await getAggregateExportData({
        configuration: {
          ...configuration,

          reportType:
            reportType as AggregateReportType,

          fileFormat: "XLSX",
        },
      });

    const tables: PdfReportTable[] =
      dataset.sheets.map((sheet) => ({
        title: sheet.name,

        headers: sheet.headers,

        rows: sheet.rows,
      }));

    return {
      reportName: dataset.reportName,

      editionName: dataset.editionName,

      stateName: dataset.stateName,

      generatedAt: dataset.generatedAt,

      totalRecords: dataset.totalRows,

      metrics: [
        {
          label: "Total Unique Participants",

          value: dataset.totalParticipants,
        },
      ],

      tables,

      notes: [
        "Archived participants are excluded.",

        "A participant registered for multiple sports is counted once per applicable sport.",

        "Sport totals should not be added together to calculate unique national registrations.",
      ],
    };
  }

  // ==========================================
  // PARTICIPANT AND COMPLIANCE REPORTS
  // ==========================================

  const isCompliance =
    COMPLIANCE_REPORT_TYPES.some(
      (type) => type === reportType
    );

  if (
    !isCompliance &&
    reportType !== "PARTICIPANTS"
  ) {
    throw new BulkManagementError(
      "Unsupported PDF report category.",
      "VALIDATION_ERROR"
    );
  }

  // The existing compliance service does not
  // implement sport/event filtering.
  // Reject unsupported filters rather than
  // silently generating an incorrect report.

  if (
    configuration.filters.sportId ||
    configuration.filters.eventId
  ) {
    throw new BulkManagementError(
      "Sport and event filters are not currently supported for participant or compliance PDFs. Use Excel for sport-filtered participant reports.",
      "VALIDATION_ERROR"
    );
  }

  const sourceReportType =
    reportType === "PARTICIPANTS"
      ? "VERIFICATION"
      : reportType as ComplianceReportType;

  const dataset =
    await getComplianceExportData({
      configuration: {
        ...configuration,

        reportType: sourceReportType,

        fileFormat: "XLSX",
      },

      outstandingOnly:
        request.outstandingOnly,
    });

  const summary =
    dataset.summary;

  const metrics: PdfReportMetric[] = [
    {
      label: "Total Scoped Participants",

      value: summary.totalParticipants,
    },
    {
      label: "Participants Included",

      value: dataset.rows.length,
    },
    {
      label: "Verified Participants",

      value: summary.verifiedParticipants,
    },
    {
      label: "Participants Not Verified",

      value:
        summary.participantsNotVerified,
    },
    {
      label: "Verification Rate",

      value:
        `${summary.verificationRate}%`,
    },
  ];

  if (
    reportType === "VERIFICATION" ||
    reportType === "DOCUMENT_COMPLIANCE"
  ) {
    metrics.push(
      {
        label: "Passport Photographs Missing",

        value: summary.passportMissing,
      },
      {
        label: "Signed Registration Forms Missing",

        value: summary.signedFormMissing,
      },
      {
        label: "Participants With Complete Documents",

        value:
          summary.participantsWithCompleteDocuments,
      },
      {
        label: "Document Completion Rate",

        value:
          `${summary.documentCompletionRate}%`,
      }
    );
  }

  if (
    reportType === "BIOMETRIC_COMPLIANCE"
  ) {
    for (
      const [status, count] of Object.entries(
        summary.biometricStatusCounts
      )
    ) {
      metrics.push({
        label: `Biometric Status: ${status}`,

        value: count,
      });
    }
  }

  const notes = [
    "Archived participants are excluded.",

    "This report reflects recorded registration information at the time of generation.",

    "Raw fingerprints, full NIN and private storage paths are excluded.",
  ];

  if (request.outstandingOnly) {
    notes.push(
      "The detailed table contains outstanding cases only. Summary statistics describe the entire filtered population."
    );
  }

  if (
    reportType === "BIOMETRIC_COMPLIANCE"
  ) {
    notes.push(
      "Biometric statistics reflect stored participant status values."
    );
  }

  return {
    reportName:
      reportType === "PARTICIPANTS"
        ? "Participant Registration Report"
        : dataset.reportName,

    editionName: dataset.editionName,

    stateName: dataset.stateName,

    generatedAt: dataset.generatedAt,

    totalRecords: dataset.rows.length,

    metrics,

    tables: [
      createComplianceTable(
        dataset.rows,
        reportType
      ),
    ],

    notes,
  };
}