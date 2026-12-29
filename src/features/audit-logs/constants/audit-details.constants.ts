export const AUDIT_EXPORT_FORMATS = [
  "CSV",
  "XLSX",
] as const;

export type AuditExportFormat =
  (typeof AUDIT_EXPORT_FORMATS)[number];

export const AUDIT_EXPORT_LIMITS = {
  MAX_RECORDS: 5000,
  BATCH_SIZE: 100,
  MAX_FILE_BYTES: 4 * 1024 * 1024,
} as const;

export const AUDIT_EXPORT_HEADERS = [
  "Event ID",
  "Activity",
  "Module",
  "Outcome",
  "Severity",
  "Administrator ID",
  "Administrator Role",
  "State",
  "Resource Type",
  "Resource ID",
  "Occurred At (UTC)",
  "Source",
] as const;

export const AUDIT_EXPORT_ENDPOINT =
  "/api/audit-logs/export";