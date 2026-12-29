export const AUDIT_SECURITY_LIMITS = {

  MAX_SNAPSHOT_RECORDS: 5000,

  MAX_EXPORT_REQUESTS_PER_MINUTE: 5,

  EXPORT_RATE_WINDOW_SECONDS: 60,

  MAX_EXPORT_FILE_BYTES: 4 * 1024 * 1024,

} as const;

export const AUDIT_SECURITY_MESSAGES = {

  EXPORT_RATE_LIMITED:
    "Too many audit export requests. Please try again shortly.",

  EXPORT_LIMIT_EXCEEDED:
    "Too many audit records. Refine your filters before exporting.",

  INVALID_SNAPSHOT:
    "The audit service returned an invalid export snapshot.",

  EXPORT_ACCESS_DENIED:
    "You are not authorized to export these audit records.",

  EXPORT_RETRIEVAL_FAILED:
    "Unable to retrieve audit records for export.",

} as const;

export const AUDIT_RETENTION_STATUS = {

  POLICY_APPROVAL_REQUIRED:
    "POLICY_APPROVAL_REQUIRED",

  ENFORCEMENT_DISABLED:
    "ENFORCEMENT_DISABLED",

} as const;