export const COMPLIANCE_REPORT_TYPES = [
  "VERIFICATION",
  "BIOMETRIC_COMPLIANCE",
  "DOCUMENT_COMPLIANCE",
] as const;

export const COMPLIANCE_REPORT_LABELS = {
  VERIFICATION: "Verification Status Report",

  BIOMETRIC_COMPLIANCE:
    "Biometric Compliance Report",

  DOCUMENT_COMPLIANCE:
    "Registration Document Compliance Report",
} as const;

export const COMPLIANCE_EXPORT_FORMATS = [
  "XLSX",
  "CSV",
] as const;

export const COMPLIANCE_EXPORT_LIMITS = {
  PAGE_SIZE: 500,

  REFERENCE_BATCH_SIZE: 100,

  MAX_PARTICIPANTS: 5000,

  MAX_DOCUMENT_RECORDS: 20000,

  MAX_FILE_SIZE_BYTES: 4 * 1024 * 1024,

  MAX_REQUEST_BYTES: 32 * 1024,
} as const;

export const COMPLIANCE_DOCUMENT_TYPES = {
  PASSPORT: "PASSPORT_PHOTO",

  SIGNED_FORM: "SIGNED_REGISTRATION_FORM",
} as const;

export const COMPLIANCE_BASE_COLUMNS = [
  "Registration ID",
  "Surname",
  "First Name",
  "State",
  "School",
] as const;

export const COMPLIANCE_REPORT_COLUMNS = {
  VERIFICATION: [
    ...COMPLIANCE_BASE_COLUMNS,
    "Verification Status",
    "Biometric Status",
    "Passport Photograph",
    "Signed Registration Form",
    "Document Requirements Outstanding",
  ],

  BIOMETRIC_COMPLIANCE: [
    ...COMPLIANCE_BASE_COLUMNS,
    "Biometric Status",
    "Verification Status",
  ],

  DOCUMENT_COMPLIANCE: [
    ...COMPLIANCE_BASE_COLUMNS,
    "Passport Photograph",
    "Signed Registration Form",
    "Missing Documents",
    "Verification Status",
  ],
} as const;