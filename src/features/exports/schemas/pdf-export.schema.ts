import { z } from "zod";

import {
  exportConfigurationSchema,
} from "./export-configuration.schema";

import {
  PDF_PAGE_ORIENTATIONS,
} from "../constants/pdf-export.constants";

export const pdfExportRequestSchema = z
  .object({
    configuration: exportConfigurationSchema,

    orientation: z
      .enum(PDF_PAGE_ORIENTATIONS)
      .default("landscape"),

    outstandingOnly:
      z.boolean().default(false),
  })
  .strict()
  .superRefine((value, context) => {
    const { configuration } = value;

    if (configuration.fileFormat !== "PDF") {
      context.addIssue({
        code: "custom",

        path: [
          "configuration",
          "fileFormat",
        ],

        message: "Select PDF as the export format.",
      });
    }

    if (
      value.outstandingOnly &&
      configuration.reportType !== "VERIFICATION" &&
      configuration.reportType !== "DOCUMENT_COMPLIANCE"
    ) {
      context.addIssue({
        code: "custom",

        path: ["outstandingOnly"],

        message:
          "Outstanding-only coverage is not supported for this report.",
      });
    }
  });