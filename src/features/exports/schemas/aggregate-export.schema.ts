import { z } from "zod";

import {
  exportConfigurationSchema,
} from "./export-configuration.schema";

import {
  AGGREGATE_REPORT_TYPES,
  AGGREGATE_EXPORT_FORMATS,
} from "../constants/aggregate-export.constants";

import type {
  AggregateExportRequest,
} from "../types/aggregate-export.types";

export const aggregateExportRequestSchema = z
  .object({
    configuration: exportConfigurationSchema,
  })
  .strict()
  .superRefine((value, context) => {
    const configuration = value.configuration;

    const validReport =
      AGGREGATE_REPORT_TYPES.some(
        (report) =>
          report === configuration.reportType
      );

    if (!validReport) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "reportType"],
        message: "Unsupported aggregate report.",
      });
    }

    const validFormat =
      AGGREGATE_EXPORT_FORMATS.some(
        (format) =>
          format === configuration.fileFormat
      );

    if (!validFormat) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "fileFormat"],
        message: "Select Excel or CSV.",
      });
    }

    if (
      Object.values(configuration.filters).some(
        (value) => value !== undefined
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "filters"],
        message:
          "Aggregate reports support championship and state scope only.",
      });
    }

    if (
      configuration.reportType === "NATIONAL_SUMMARY" &&
      configuration.stateId !== null
    ) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "stateId"],
        message:
          "National summary requires national scope.",
      });
    }
  })
  .transform(
    (value): AggregateExportRequest =>
      value as AggregateExportRequest
  );