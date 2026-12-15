
import { z } from "zod";

import {
  BULK_JOB_STATUSES,
  PHOTO_UPLOAD_METHODS,
  BULK_MANAGEMENT_LIMITS,
} from "../constants/bulk-management.constants";

export const jobIdSchema = z
  .string()
  .uuid("Invalid job identifier.");

export const createImportJobSchema = z.object({
  editionId: z
    .string()
    .uuid("Invalid championship edition."),

  stateId: z
    .string()
    .uuid("Invalid state identifier."),

  fileName: z
    .string()
    .trim()
    .min(1, "Filename is required.")
    .max(
      BULK_MANAGEMENT_LIMITS.MAX_FILENAME_LENGTH,
      "Filename is too long."
    )
    .refine(
      (value) => !/[\/\\\x00-\x1F\x7F]/.test(value),
      "Invalid filename."
    )
    .refine(
      (value) => /\.(xlsx|csv)$/i.test(value),
      "Only XLSX and CSV files are supported."
    ),
});

export const createPhotoUploadJobSchema = z.object({
  editionId: z
    .string()
    .uuid("Invalid championship edition."),

  stateId: z
    .string()
    .uuid("Invalid state identifier."),

  uploadMethod: z.enum(PHOTO_UPLOAD_METHODS),

  importJobId: z
    .string()
    .uuid("Invalid import job identifier.")
    .nullable()
    .optional(),
});

export const bulkJobFiltersSchema = z.object({
  stateId: z.string().uuid().optional(),

  editionId: z.string().uuid().optional(),

  status: z.enum(BULK_JOB_STATUSES).optional(),

  page: z
    .number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  pageSize: z
    .number()
    .int()
    .min(1)
    .max(BULK_MANAGEMENT_LIMITS.MAX_PAGE_SIZE)
    .default(BULK_MANAGEMENT_LIMITS.DEFAULT_PAGE_SIZE),
});

const countSchema = z.number().int().nonnegative();

const jobProgressBaseSchema = z.object({
  jobId: z.string().uuid(),
  status: z.enum(BULK_JOB_STATUSES),
  createdAt: z.string(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
});

export const importJobProgressSchema =
  jobProgressBaseSchema.extend({
    totalRows: countSchema,

    counts: z.object({
      recordedRows: countSchema,
      pendingRows: countSchema,
      validRows: countSchema,
      invalidRows: countSchema,
      duplicateRows: countSchema,
      importedRows: countSchema,
      failedRows: countSchema,
      skippedRows: countSchema,
    }),
  });

export const photoUploadJobProgressSchema =
  jobProgressBaseSchema.extend({
    totalFiles: countSchema,

    counts: z.object({
      recordedFiles: countSchema,
      pendingFiles: countSchema,
      matchedFiles: countSchema,
      unmatchedFiles: countSchema,
      invalidFiles: countSchema,
      uploadingFiles: countSchema,
      uploadedFiles: countSchema,
      failedFiles: countSchema,
      skippedFiles: countSchema,
    }),
  });
