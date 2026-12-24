import { z } from "zod";

import {
  exportConfigurationSchema,
} from "./export-configuration.schema";

import {
  COMPLIANCE_REPORT_TYPES,
  COMPLIANCE_EXPORT_FORMATS,
} from "../constants/compliance-export.constants";

import type {
  ComplianceExportRequest,
} from "../types/compliance-export.types";

export const complianceExportRequestSchema = z
  .object({
    configuration: exportConfigurationSchema,

    outstandingOnly:
      z.boolean().default(false),
  })
  .strict()
  .superRefine((value, context) => {
    const configuration =
      value.configuration;

    const supportedReport =
      COMPLIANCE_REPORT_TYPES.some(
        (report) =>
          report === configuration.reportType
      );

    if (!supportedReport) {
      context.addIssue({
        code: "custom",

        path: [
          "configuration",
          "reportType",
        ],

        message:
          "Unsupported compliance report.",
      });
    }

    const supportedFormat =
      COMPLIANCE_EXPORT_FORMATS.some(
        (format) =>
          format === configuration.fileFormat
      );

    if (!supportedFormat) {
      context.addIssue({
        code: "custom",

        path: [
          "configuration",
          "fileFormat",
        ],

        message:
          "Select Excel or CSV.",
      });
    }

    if (
      configuration.filters.sportId ||
      configuration.filters.eventId
    ) {
      context.addIssue({
        code: "custom",

        path: [
          "configuration",
          "filters",
        ],

        message:
          "Sport and event filters are not supported for compliance reports.",
      });
    }

    if (
      configuration.reportType ===
        "BIOMETRIC_COMPLIANCE" &&
      value.outstandingOnly
    ) {
      context.addIssue({
        code: "custom",

        path: ["outstandingOnly"],

        message:
          "Use the biometric status filter to select specific enrolment statuses.",
      });
    }
  })
  .transform(
    (value): ComplianceExportRequest =>
      value as ComplianceExportRequest
  );