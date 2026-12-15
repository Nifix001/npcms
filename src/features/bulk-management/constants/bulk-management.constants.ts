
export const BULK_JOB_STATUSES = [
  "DRAFT",
  "VALIDATING",
  "READY",
  "PROCESSING",
  "COMPLETED",
  "PARTIALLY_COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const IMPORT_ROW_STATUSES = [
  "PENDING",
  "VALID",
  "INVALID",
  "DUPLICATE",
  "IMPORTED",
  "FAILED",
  "SKIPPED",
] as const;

export const PHOTO_UPLOAD_METHODS = [
  "MULTIPLE_FILES",
  "FOLDER",
  "ZIP",
] as const;

export const PHOTO_UPLOAD_ITEM_STATUSES = [
  "PENDING",
  "MATCHED",
  "UNMATCHED",
  "INVALID",
  "UPLOADING",
  "UPLOADED",
  "FAILED",
  "SKIPPED",
] as const;

export const PHOTO_MATCH_METHODS = [
  "REGISTRATION_ID",
  "EXCEL_FILENAME",
  "MANUAL",
] as const;

export const TERMINAL_JOB_STATUSES = [
  "COMPLETED",
  "PARTIALLY_COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const CANCELLABLE_JOB_STATUSES = [
  "DRAFT",
  "VALIDATING",
  "READY",
] as const;

export const BULK_JOB_STATUS_LABELS = {
  DRAFT: "Draft",
  VALIDATING: "Validating",
  READY: "Ready",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  PARTIALLY_COMPLETED: "Partially completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
} as const;

export const PHOTO_UPLOAD_METHOD_LABELS = {
  MULTIPLE_FILES: "Multiple files",
  FOLDER: "Folder upload",
  ZIP: "ZIP archive",
} as const;

export const BULK_MANAGEMENT_LIMITS = {
  MAX_PHOTOS_PER_JOB: 500,
  MAX_CONCURRENT_UPLOADS: 5,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MAX_FILENAME_LENGTH: 255,
  JOB_POLL_INTERVAL: 3000,
} as const;

export const SUPPORTED_IMPORT_EXTENSIONS = [
  ".xlsx",
  ".csv",
] as const;
