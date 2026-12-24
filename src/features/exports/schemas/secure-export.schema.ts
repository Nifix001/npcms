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

const columnKeys =
  PARTICIPANT_EXPORT_COLUMNS.map(
    (column) => column.key
  );

export const secureExportOptionsSchema = z
  .object({
    columns: z
      .array(
        z.custom<ParticipantExportColumnKey>(
          (value) =>
            typeof value === "string" &&
            columnKeys.some(
              (key) => key === value
            )
        )
      )
      .min(1)
      .max(columnKeys.length)
      .optional(),

    includeSportEntries:
      z.boolean().optional(),

    outstandingOnly:
      z.boolean().optional(),

    orientation: z
      .enum(["portrait", "landscape"])
      .optional(),
  })
  .strict();

export const secureExportRequestSchema = z
  .object({
    requestId: z.uuid(),

    configuration:
      exportConfigurationSchema,

    options:
      secureExportOptionsSchema.default({}),
  })
  .strict()
  .superRefine((value, context) => {
    const { configuration, options } = value;

    const participantSpreadsheet =
      configuration.reportType === "PARTICIPANTS" &&
      configuration.fileFormat !== "PDF";

    if (
      !participantSpreadsheet &&
      (
        options.columns !== undefined ||
        options.includeSportEntries !== undefined
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "Column selection is supported only for participant spreadsheets.",
      });
    }

    if (
      configuration.fileFormat !== "PDF" &&
      options.orientation !== undefined
    ) {
      context.addIssue({
        code: "custom",
        path: ["options", "orientation"],
        message:
          "Page orientation is supported only for PDF reports.",
      });
    }

    if (
      options.outstandingOnly &&
      configuration.reportType !== "VERIFICATION" &&
      configuration.reportType !== "DOCUMENT_COMPLIANCE"
    ) {
      context.addIssue({
        code: "custom",
        path: ["options", "outstandingOnly"],
        message:
          "Outstanding-only coverage is unsupported for this report.",
      });
    }
  });

export const secureExportDownloadSchema = z
  .object({
    jobId: z.uuid(),
  })
  .strict();