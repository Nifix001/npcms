import { z } from "zod";

import {
  exportConfigurationSchema,
} from "./export-configuration.schema";

import {
  PARTICIPANT_EXPORT_COLUMNS,
} from "../constants/participant-export.constants";

import type {
  ParticipantExportColumnKey,
} from "../constants/participant-export.constants";

import type {
  ParticipantExportRequest,
} from "../types/participant-export.types";

const columnKeys = new Set<string>(
  PARTICIPANT_EXPORT_COLUMNS.map(
    (column) => column.key
  )
);

const columnSchema = z.custom<
  ParticipantExportColumnKey
>(
  (value) =>
    typeof value === "string" &&
    columnKeys.has(value),

  {
    message: "Unsupported export column.",
  }
);

export const participantExportRequestSchema =
  z.object({
    configuration:
      exportConfigurationSchema,

    columns: z.array(columnSchema)
      .min(1)
      .max(
        PARTICIPANT_EXPORT_COLUMNS.length
      ),

    includeSportEntries:
      z.boolean().default(true),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.configuration.reportType !==
      "PARTICIPANTS"
    ) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "reportType"],
        message: "Invalid participant report type.",
      });
    }

    if (
      value.configuration.fileFormat !== "XLSX" &&
      value.configuration.fileFormat !== "CSV"
    ) {
      context.addIssue({
        code: "custom",
        path: ["configuration", "fileFormat"],
        message: "Select Excel or CSV.",
      });
    }

    if (
      !value.columns.includes(
        "registrationId"
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["columns"],
        message: "Registration ID is required.",
      });
    }

    if (
      new Set(value.columns).size !==
      value.columns.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["columns"],
        message: "Duplicate columns are not permitted.",
      });
    }
  })
  .transform(
    (value): ParticipantExportRequest =>
      value as ParticipantExportRequest
  );