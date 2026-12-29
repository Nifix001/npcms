export const IMPORT_AUDIT_EVENTS = [
  "IMPORT_JOB_CREATED",
  "IMPORT_JOB_COMPLETED",
  "IMPORT_JOB_PARTIALLY_COMPLETED",
  "IMPORT_JOB_FAILED",
  "IMPORT_JOB_CANCELLED",
] as const;

export const PHOTO_AUDIT_EVENTS = [
  "PHOTO_UPLOAD_JOB_CREATED",
  "PHOTO_UPLOAD_JOB_COMPLETED",
  "PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED",
  "PHOTO_UPLOAD_JOB_FAILED",
  "PHOTO_UPLOAD_JOB_CANCELLED",
  "PASSPORT_PHOTO_UPLOADED",
  "PASSPORT_PHOTO_REPLACED",
] as const;

export const EXPORT_AUDIT_EVENTS = [
  "EXPORT_JOB_CREATED",
  "EXPORT_JOB_COMPLETED",
  "EXPORT_JOB_FAILED",
  "EXPORT_JOB_CANCELLED",
  "EXPORT_DOWNLOAD_AUTHORIZED",
] as const;

export const DOCUMENT_AUDIT_EVENTS = [
  "DOCUMENT_UPLOADED",
  "DOCUMENT_REPLACED",
] as const;

export const ID_CARD_AUDIT_EVENTS = [
  "ID_CARD_GENERATED",
  "ID_CARD_REVOKED",
  "ID_CARD_SUPERSEDED",
  "ID_CARD_EXPIRED",
  "ID_CARD_PRINT_REQUESTED",
] as const;

export const DATA_MANAGEMENT_AUDIT_EVENTS = [
  ...IMPORT_AUDIT_EVENTS,
  ...PHOTO_AUDIT_EVENTS,
  ...EXPORT_AUDIT_EVENTS,
  ...DOCUMENT_AUDIT_EVENTS,
  ...ID_CARD_AUDIT_EVENTS,
] as const;

export type DataManagementAuditEvent =
  (typeof DATA_MANAGEMENT_AUDIT_EVENTS)[number];

export type DataManagementAuditCategory =
  | "IMPORTS"
  | "PHOTOS"
  | "EXPORTS"
  | "DOCUMENTS"
  | "ID_CARDS";

export const DATA_MANAGEMENT_FAILURE_EVENTS = [
  "IMPORT_JOB_FAILED",
  "PHOTO_UPLOAD_JOB_FAILED",
  "EXPORT_JOB_FAILED",
] as const;

export const DATA_MANAGEMENT_WARNING_EVENTS = [
  "IMPORT_JOB_PARTIALLY_COMPLETED",
  "IMPORT_JOB_FAILED",
  "IMPORT_JOB_CANCELLED",

  "PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED",
  "PHOTO_UPLOAD_JOB_FAILED",
  "PHOTO_UPLOAD_JOB_CANCELLED",

  "EXPORT_JOB_FAILED",
  "EXPORT_JOB_CANCELLED",

  "ID_CARD_REVOKED",
] as const;

export const DATA_MANAGEMENT_AUDIT_LABELS: Readonly<
  Record<DataManagementAuditEvent, string>
> = {
  IMPORT_JOB_CREATED:
    "Import job created",

  IMPORT_JOB_COMPLETED:
    "Import job completed",

  IMPORT_JOB_PARTIALLY_COMPLETED:
    "Import job partially completed",

  IMPORT_JOB_FAILED:
    "Import job failed",

  IMPORT_JOB_CANCELLED:
    "Import job cancelled",

  PHOTO_UPLOAD_JOB_CREATED:
    "Photo upload job created",

  PHOTO_UPLOAD_JOB_COMPLETED:
    "Photo upload job completed",

  PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED:
    "Photo upload job partially completed",

  PHOTO_UPLOAD_JOB_FAILED:
    "Photo upload job failed",

  PHOTO_UPLOAD_JOB_CANCELLED:
    "Photo upload job cancelled",

  PASSPORT_PHOTO_UPLOADED:
    "Passport photograph uploaded",

  PASSPORT_PHOTO_REPLACED:
    "Passport photograph replaced",

  EXPORT_JOB_CREATED:
    "Export job created",

  EXPORT_JOB_COMPLETED:
    "Export job completed",

  EXPORT_JOB_FAILED:
    "Export job failed",

  EXPORT_JOB_CANCELLED:
    "Export job cancelled",

  EXPORT_DOWNLOAD_AUTHORIZED:
    "Export download authorized",

  DOCUMENT_UPLOADED:
    "Participant document uploaded",

  DOCUMENT_REPLACED:
    "Participant document replaced",

  ID_CARD_GENERATED:
    "Participant ID card generated",

  ID_CARD_REVOKED:
    "Participant ID card revoked",

  ID_CARD_SUPERSEDED:
    "Participant ID card superseded",

  ID_CARD_EXPIRED:
    "Participant ID card expired",

  ID_CARD_PRINT_REQUESTED:
    "Participant ID card print requested",
};

export const DATA_MANAGEMENT_AUDIT_DESCRIPTIONS: Readonly<
  Record<DataManagementAuditEvent, string>
> = {
  IMPORT_JOB_CREATED:
    "A new participant import job was created.",

  IMPORT_JOB_COMPLETED:
    "The participant import job completed successfully.",

  IMPORT_JOB_PARTIALLY_COMPLETED:
    "The participant import job completed with unresolved records.",

  IMPORT_JOB_FAILED:
    "The participant import job encountered a processing failure.",

  IMPORT_JOB_CANCELLED:
    "The participant import job was cancelled.",

  PHOTO_UPLOAD_JOB_CREATED:
    "A new bulk passport photograph upload job was created.",

  PHOTO_UPLOAD_JOB_COMPLETED:
    "The bulk passport photograph upload job completed.",

  PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED:
    "The bulk passport photograph upload job completed with unresolved items.",

  PHOTO_UPLOAD_JOB_FAILED:
    "The bulk passport photograph upload job encountered a failure.",

  PHOTO_UPLOAD_JOB_CANCELLED:
    "The bulk passport photograph upload job was cancelled.",

  PASSPORT_PHOTO_UPLOADED:
    "A participant passport photograph was successfully finalized.",

  PASSPORT_PHOTO_REPLACED:
    "An existing participant passport photograph was replaced.",

  EXPORT_JOB_CREATED:
    "A new report export job was created.",

  EXPORT_JOB_COMPLETED:
    "The requested report was generated successfully.",

  EXPORT_JOB_FAILED:
    "The report generation operation encountered a failure.",

  EXPORT_JOB_CANCELLED:
    "The report export job was cancelled.",

  EXPORT_DOWNLOAD_AUTHORIZED:
    "An administrator was authorized to download a generated report.",

  DOCUMENT_UPLOADED:
    "A participant document upload was successfully finalized.",

  DOCUMENT_REPLACED:
    "An existing participant document was replaced.",

  ID_CARD_GENERATED:
    "A participant ID card credential was issued.",

  ID_CARD_REVOKED:
    "A participant ID card credential was revoked.",

  ID_CARD_SUPERSEDED:
    "An existing participant ID card was superseded by another issuance.",

  ID_CARD_EXPIRED:
    "A participant ID card was recorded as expired.",

  ID_CARD_PRINT_REQUESTED:
    "A participant ID card print operation was requested.",
};