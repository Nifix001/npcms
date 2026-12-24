import { z } from "zod";

import {
  EXPORT_REPORT_TYPES,
  EXPORT_FILE_FORMATS,
  EXPORT_JOB_STATUSES,
  EXPORT_LIMITS,
} from "../constants/export.constants";

export const createExportJobSchema = z
  .object({
    requestId: z.string().uuid(),

    editionId: z.string().uuid(),

    stateId: z.string().uuid().nullable(),

    reportType: z.enum(
      EXPORT_REPORT_TYPES
    ),

    fileFormat: z.enum(
      EXPORT_FILE_FORMATS
    ),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.reportType === "NATIONAL_SUMMARY" &&
      value.stateId !== null
    ) {
      context.addIssue({
        code: "custom",

        path: ["stateId"],

        message:
          "National summary reports require national scope.",
      });
    }
  });

export const exportJobFiltersSchema = z
  .object({
    status: z.enum(
      EXPORT_JOB_STATUSES
    ).optional(),

    reportType: z.enum(
      EXPORT_REPORT_TYPES
    ).optional(),

    page: z.number()
      .int()
      .min(1)
      .max(10000)
      .default(1),

    pageSize: z.number()
      .int()
      .min(1)
      .max(EXPORT_LIMITS.MAX_PAGE_SIZE)
      .default(EXPORT_LIMITS.DEFAULT_PAGE_SIZE),
  })
  .strict();

export const exportJobIdSchema = z
  .object({
    jobId: z.string().uuid(),
  })
  .strict();