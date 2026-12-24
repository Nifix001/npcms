import { z } from "zod";

import {
  EXPORT_REPORT_TYPES,
  EXPORT_FILE_FORMATS,
  EXPORT_JOB_STATUSES,
  EXPORT_LIMITS,
} from "../constants/export.constants";

import {
  exportRecordFiltersSchema,
  exportConfigurationSchema,
} from "./export-configuration.schema";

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

    filters:
      exportRecordFiltersSchema.default({}),
  })
  .strict()
  .superRefine((value, context) => {
    const {
      requestId,
      ...configuration
    } = value;

    void requestId;

    const result =
      exportConfigurationSchema.safeParse(
        configuration
      );

    if (!result.success) {
      for (const issue of result.error.issues) {
        context.addIssue({
          code: "custom",

          path: issue.path,

          message: issue.message,
        });
      }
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