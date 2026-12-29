export const AUDIT_MODULES = [
  "PARTICIPANTS",
  "SCHOOLS",
  "STATES",
  "SPORTS",
  "CHAMPIONSHIP_EVENTS",
  "BIOMETRICS",
  "VERIFICATION",
  "DOCUMENTS",
  "PHOTOS",
  "IMPORTS",
  "EXPORTS",
  "ID_CARDS",
  "ADMINISTRATORS",
  "AUTHENTICATION",
  "SETTINGS",
  "PROFILE",
  "SYSTEM",
] as const;

export const AUDIT_OUTCOMES = [
  "SUCCESS",
  "FAILURE",
  "DENIED",
] as const;

export const AUDIT_SEVERITIES = [
  "INFO",
  "WARNING",
  "CRITICAL",
] as const;

export const AUDIT_MODULE_LABELS = {

  PARTICIPANTS: "Participants",

  SCHOOLS: "Schools",

  STATES: "States",

  SPORTS: "Sports",

  CHAMPIONSHIP_EVENTS: "Championship events",

  BIOMETRICS: "Biometrics",

  VERIFICATION: "Verification",

  DOCUMENTS: "Documents",

  PHOTOS: "Passport photographs",

  IMPORTS: "Data imports",

  EXPORTS: "Data exports",

  ID_CARDS: "ID cards",

  ADMINISTRATORS: "Administrators",

  AUTHENTICATION: "Authentication",

  SETTINGS: "Settings",

  PROFILE: "Personal profile",

  SYSTEM: "System",

} as const;

export const AUDIT_OUTCOME_LABELS = {

  SUCCESS: "Successful",

  FAILURE: "Failed",

  DENIED: "Access denied",

} as const;

export const AUDIT_SEVERITY_LABELS = {

  INFO: "Information",

  WARNING: "Warning",

  CRITICAL: "Critical",

} as const;

export const AUDIT_LIMITS = {

  MAX_ACTION_LENGTH: 80,

  MAX_RESOURCE_TYPE_LENGTH: 64,

  MAX_METADATA_BYTES: 4096,

  MAX_METADATA_CODE_LENGTH: 64,

  MAX_METADATA_COUNT: 999_999_999_999,

  MAX_CHANGED_FIELDS: 50,

  MAX_CHANGED_FIELD_LENGTH: 64,

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 100,

  MAX_PAGE: 10000,

  MAX_SEARCH_LENGTH: 100,

} as const;

export const AUDIT_ROUTES = {

  AUDIT_LOGS: "/audit-logs",

} as const;

export const AUDIT_MESSAGES = {

  ACCESS_DENIED:
    "You do not have permission to access these audit records.",

  INVALID_EVENT:
    "The audit event contains invalid information.",

  INVALID_METADATA:
    "The audit metadata contains unsupported information.",

  RECORDING_FAILED:
    "The audit event could not be recorded.",

  RETRIEVAL_FAILED:
    "Audit records could not be retrieved.",

} as const;