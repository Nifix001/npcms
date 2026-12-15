
import type { Database } from "@/types/database.types";

type PublicSchema = Database["public"];

export type BulkJobStatus =
  PublicSchema["Enums"]["bulk_job_status"];

export type ImportRowStatus =
  PublicSchema["Enums"]["import_row_status"];

export type PhotoUploadMethod =
  PublicSchema["Enums"]["photo_upload_method"];

export type PhotoMatchMethod =
  PublicSchema["Enums"]["photo_match_method"];

export type PhotoUploadItemStatus =
  PublicSchema["Enums"]["photo_upload_item_status"];

export type ImportJob =
  PublicSchema["Tables"]["import_jobs"]["Row"];

export type ImportJobRow =
  PublicSchema["Tables"]["import_job_rows"]["Row"];

export type PhotoUploadJob =
  PublicSchema["Tables"]["photo_upload_jobs"]["Row"];

export type PhotoUploadJobItem =
  PublicSchema["Tables"]["photo_upload_job_items"]["Row"];

export interface CreateImportJobInput {
  editionId: string;
  stateId: string;
  fileName: string;
}

export interface CreatePhotoUploadJobInput {
  editionId: string;
  stateId: string;
  uploadMethod: PhotoUploadMethod;
  importJobId?: string | null;
}

export interface BulkJobFilters {
  stateId?: string;
  editionId?: string;
  status?: BulkJobStatus;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ImportJobCounts {
  recordedRows: number;
  pendingRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  importedRows: number;
  failedRows: number;
  skippedRows: number;
}

export interface PhotoUploadJobCounts {
  recordedFiles: number;
  pendingFiles: number;
  matchedFiles: number;
  unmatchedFiles: number;
  invalidFiles: number;
  uploadingFiles: number;
  uploadedFiles: number;
  failedFiles: number;
  skippedFiles: number;
}

export interface ImportJobProgress {
  jobId: string;
  status: BulkJobStatus;
  totalRows: number;
  counts: ImportJobCounts;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface PhotoUploadJobProgress {
  jobId: string;
  status: BulkJobStatus;
  totalFiles: number;
  counts: PhotoUploadJobCounts;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export type BulkActionErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export type BulkActionResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
      code: BulkActionErrorCode;
    };
