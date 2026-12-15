
import type {
  BulkJobStatus,
  ImportJobProgress,
  PhotoUploadJobProgress,
} from "../types/bulk-management.types";

export function isTerminalJob(
  status: BulkJobStatus
): boolean {
  return (
    status === "COMPLETED" ||
    status === "PARTIALLY_COMPLETED" ||
    status === "FAILED" ||
    status === "CANCELLED"
  );
}

export function isCancellableJob(
  status: BulkJobStatus
): boolean {
  return (
    status === "DRAFT" ||
    status === "VALIDATING" ||
    status === "READY"
  );
}

export function isActiveJob(
  status: BulkJobStatus
): boolean {
  return (
    status === "VALIDATING" ||
    status === "PROCESSING"
  );
}

export function calculatePercentage(
  completed: number,
  total: number
): number {
  if (
    !Number.isFinite(completed) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return 0;
  }

  return Math.min(
    100,
    Math.max(
      0,
      Math.round((completed / total) * 100)
    )
  );
}

export function calculateImportProgress(
  progress: ImportJobProgress
): number {
  const { counts, totalRows } = progress;

  const processed =
    counts.importedRows +
    counts.failedRows +
    counts.skippedRows +
    counts.invalidRows +
    counts.duplicateRows;

  return calculatePercentage(
    processed,
    totalRows
  );
}

export function calculateImportSuccessRate(
  progress: ImportJobProgress
): number {
  return calculatePercentage(
    progress.counts.importedRows,
    progress.totalRows
  );
}

export function calculatePhotoUploadProgress(
  progress: PhotoUploadJobProgress
): number {
  const { counts, totalFiles } = progress;

  const processed =
    counts.uploadedFiles +
    counts.failedFiles +
    counts.invalidFiles +
    counts.skippedFiles;

  return calculatePercentage(
    processed,
    totalFiles
  );
}

export function calculatePhotoUploadSuccessRate(
  progress: PhotoUploadJobProgress
): number {
  return calculatePercentage(
    progress.counts.uploadedFiles,
    progress.totalFiles
  );
}
