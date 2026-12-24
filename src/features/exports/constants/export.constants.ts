export const EXPORT_REPORT_TYPES = [
  "PARTICIPANTS",
  "SCHOOLS",
  "STATES",
  "SPORTS",
  "VERIFICATION",
  "BIOMETRIC_COMPLIANCE",
  "DOCUMENT_COMPLIANCE",
  "NATIONAL_SUMMARY",
] as const;

export const EXPORT_FILE_FORMATS = [
  "XLSX",
  "CSV",
  "PDF",
] as const;

export const EXPORT_JOB_STATUSES = [
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
] as const;

export const EXPORT_REPORT_LABELS = {
  PARTICIPANTS: "Participant Reports",
  SCHOOLS: "School Reports",
  STATES: "State Reports",
  SPORTS: "Sports Reports",
  VERIFICATION: "Verification Reports",
  BIOMETRIC_COMPLIANCE: "Biometric Compliance",
  DOCUMENT_COMPLIANCE: "Document Compliance",
  NATIONAL_SUMMARY: "National Summary",
} as const;

export const EXPORT_FORMAT_LABELS = {
  XLSX: "Excel",
  CSV: "CSV",
  PDF: "PDF",
} as const;

export const EXPORT_STATUS_LABELS = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
} as const;

export const EXPORT_REPORT_DESCRIPTIONS = {
  PARTICIPANTS:
    "Participant registration and championship participation records.",

  SCHOOLS:
    "School registration and participation statistics.",

  STATES:
    "State-level registration and championship statistics.",

  SPORTS:
    "Sports, events and participant distribution.",

  VERIFICATION:
    "Verified, pending and rejected participant records.",

  BIOMETRIC_COMPLIANCE:
    "Biometric enrolment and approved exemption statuses.",

  DOCUMENT_COMPLIANCE:
    "Passport photographs, signed forms and missing documents.",

  NATIONAL_SUMMARY:
    "Consolidated championship-wide reports.",
} as const;

export const EXPORT_LIMITS = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MAX_ACTIVE_JOBS: 5,
  MAX_FILE_SIZE_BYTES: 50 * 1024 * 1024,
  FILE_RETENTION_HOURS: 24,
  SIGNED_URL_EXPIRY_SECONDS: 300,
  JOB_POLL_INTERVAL_MS: 5000,
} as const;

export const EXPORT_STORAGE_BUCKET =
  "generated-exports";

export const EXPORT_MIME_TYPES = {
  XLSX:
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  CSV: "text/csv",

  PDF: "application/pdf",
} as const;