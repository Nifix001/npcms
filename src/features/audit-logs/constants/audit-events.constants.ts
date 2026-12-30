import type { AuditModule, AuditOutcome, AuditSeverity } from "../types/audit.types";

interface AuditEventDefinition {
  module: AuditModule;
  resourceType: string;
  outcome: AuditOutcome;
  severity: AuditSeverity;
  requiresState: boolean;
  requiresResource: boolean;
  allowSystemActor: boolean;
}

function defineEvent(
  module: AuditModule,
  resourceType: string,
  options: Partial<Omit<AuditEventDefinition, "module" | "resourceType">> = {}
): AuditEventDefinition {
  return {
    module,
    resourceType,
    outcome: "SUCCESS",
    severity: "INFO",
    requiresState: true,
    requiresResource: true,
    allowSystemActor: false,
    ...options,
  };
}

export const AUDIT_EVENTS = {

  // PARTICIPANTS
  PARTICIPANT_CREATED:
    defineEvent("PARTICIPANTS", "participant"),
  PARTICIPANT_UPDATED:
    defineEvent("PARTICIPANTS", "participant"),
  PARTICIPANT_ARCHIVED:
    defineEvent("PARTICIPANTS", "participant", {
      severity: "WARNING",
    }),

  // SCHOOLS
  SCHOOL_CREATED:
    defineEvent("SCHOOLS", "school"),
  SCHOOL_UPDATED:
    defineEvent("SCHOOLS", "school"),
  SCHOOL_ARCHIVED:
    defineEvent("SCHOOLS", "school", {
      severity: "WARNING",
    }),

  // STATES
  STATE_UPDATED:
    defineEvent("STATES", "state"),

  // SPORTS
  SPORT_CREATED:
    defineEvent("SPORTS", "sport", {
      requiresState: false,
    }),
  SPORT_UPDATED:
    defineEvent("SPORTS", "sport", {
      requiresState: false,
    }),

  // CHAMPIONSHIP_EVENTS
  CHAMPIONSHIP_EVENT_CREATED:
    defineEvent("CHAMPIONSHIP_EVENTS", "championship_event", {
      requiresState: false,
    }),
  CHAMPIONSHIP_EVENT_UPDATED:
    defineEvent("CHAMPIONSHIP_EVENTS", "championship_event", {
      requiresState: false,
    }),

  // BIOMETRICS
  BIOMETRIC_ENROLLED:
    defineEvent("BIOMETRICS", "participant"),
  BIOMETRIC_REENROLLED:
    defineEvent("BIOMETRICS", "participant"),
  BIOMETRIC_EXEMPTION_REQUESTED:
    defineEvent("BIOMETRICS", "participant"),
  BIOMETRIC_EXEMPTION_APPROVED:
    defineEvent("BIOMETRICS", "participant", {
      severity: "WARNING",
    }),
  BIOMETRIC_EXEMPTION_REJECTED:
    defineEvent("BIOMETRICS", "participant", {
      severity: "WARNING",
    }),

  CHAMPIONSHIP_EDITION_CREATED: defineEvent(
    "SETTINGS",
    "championship_edition",
    {
      requiresState: false,
    }
  ),

  ADMINISTRATOR_PREFERENCES_UPDATED: defineEvent(
    "PROFILE",
    "administrator",
    {
      requiresState: false,
    }
  ),

  CHAMPIONSHIP_EDITION_UPDATED: defineEvent(
    "SETTINGS",
    "championship_edition",
    {
      requiresState: false,
      severity: "WARNING",
    }
  ),

  EDITION_ELIGIBILITY_UPDATED: defineEvent(
    "SETTINGS",
    "championship_edition",
    {
      requiresState: false,
      severity: "WARNING",
    }
  ),

  // VERIFICATION
  PARTICIPANT_VERIFIED:
    defineEvent("VERIFICATION", "participant"),
  PARTICIPANT_REJECTED:
    defineEvent("VERIFICATION", "participant", {
      severity: "WARNING",
    }),
  PARTICIPANT_CORRECTION_REQUESTED:
    defineEvent("VERIFICATION", "participant"),
  PARTICIPANT_VERIFICATION_INVALIDATED:
    defineEvent("VERIFICATION", "participant", {
      severity: "WARNING",
    }),

  // DOCUMENTS
  DOCUMENT_UPLOADED:
    defineEvent("DOCUMENTS", "document"),
  DOCUMENT_REPLACED:
    defineEvent("DOCUMENTS", "document"),

  // PHOTOS
  PASSPORT_PHOTO_UPLOADED:
    defineEvent("PHOTOS", "participant"),
  PASSPORT_PHOTO_REPLACED:
    defineEvent("PHOTOS", "participant"),
  PHOTO_UPLOAD_JOB_CREATED:
    defineEvent("PHOTOS", "photo_upload_job"),
  PHOTO_UPLOAD_JOB_COMPLETED:
    defineEvent("PHOTOS", "photo_upload_job"),
  PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED:
    defineEvent("PHOTOS", "photo_upload_job", {
      severity: "WARNING",
    }),
  PHOTO_UPLOAD_JOB_CANCELLED:
    defineEvent("PHOTOS", "photo_upload_job", {
      severity: "WARNING",
    }),
  PHOTO_UPLOAD_JOB_FAILED:
    defineEvent("PHOTOS", "photo_upload_job", {
      outcome: "FAILURE",
      severity: "WARNING",
    }),

  // IMPORTS
  IMPORT_JOB_CREATED:
    defineEvent("IMPORTS", "import_job"),
  IMPORT_JOB_COMPLETED:
    defineEvent("IMPORTS", "import_job"),
  IMPORT_JOB_PARTIALLY_COMPLETED:
    defineEvent("IMPORTS", "import_job", {
      severity: "WARNING",
    }),
  IMPORT_JOB_CANCELLED:
    defineEvent("IMPORTS", "import_job", {
      severity: "WARNING",
    }),
  IMPORT_JOB_FAILED:
    defineEvent("IMPORTS", "import_job", {
      outcome: "FAILURE",
      severity: "WARNING",
    }),

  // EXPORTS
  EXPORT_JOB_CREATED:
    defineEvent("EXPORTS", "export_job", {
      requiresState: false,
    }),
  EXPORT_JOB_COMPLETED:
    defineEvent("EXPORTS", "export_job", {
      requiresState: false,
    }),
  EXPORT_DOWNLOAD_AUTHORIZED:
    defineEvent("EXPORTS", "export_job", {
      requiresState: false,
    }),
  EXPORT_JOB_FAILED:
    defineEvent("EXPORTS", "export_job", {
      requiresState: false,
      outcome: "FAILURE",
      severity: "WARNING",
    }),
  EXPORT_JOB_CANCELLED:
    defineEvent("EXPORTS", "export_job", {
      requiresState: false,
      severity: "WARNING",
    }),

  // ID_CARDS
  ID_CARD_GENERATED:
    defineEvent("ID_CARDS", "participant"),
  ID_CARD_SUPERSEDED:
    defineEvent("ID_CARDS", "participant"),
  ID_CARD_PRINT_REQUESTED:
    defineEvent("ID_CARDS", "participant"),
  ID_CARD_REVOKED:
    defineEvent("ID_CARDS", "participant", {
      severity: "WARNING",
    }),
  ID_CARD_EXPIRED:
    defineEvent("ID_CARDS", "participant", {
      allowSystemActor: true,
    }),

  // ADMINISTRATORS
  ADMIN_INVITATION_CREATED:
    defineEvent("ADMINISTRATORS", "administrator_invitation", {
      requiresState: false,
    }),
  ADMIN_INVITATION_STATUS_CHANGED:
    defineEvent("ADMINISTRATORS", "administrator_invitation", {
      requiresState: false,
    }),
  ADMIN_ACCOUNT_CREATED:
    defineEvent("ADMINISTRATORS", "administrator", {
      requiresState: false,
    }),
  ADMIN_ROLE_CHANGED:
    defineEvent("ADMINISTRATORS", "administrator", {
      requiresState: false,
      severity: "WARNING",
    }),
  ADMIN_STATE_REASSIGNED:
    defineEvent("ADMINISTRATORS", "administrator", {
      requiresState: false,
      severity: "WARNING",
    }),
  ADMIN_ACCOUNT_ACTIVATED:
    defineEvent("ADMINISTRATORS", "administrator", {
      requiresState: false,
      severity: "WARNING",
    }),
  ADMIN_ACCOUNT_DEACTIVATED:
    defineEvent("ADMINISTRATORS", "administrator", {
      requiresState: false,
      severity: "WARNING",
    }),

  // PROFILE
  ADMIN_PROFILE_UPDATED:
    defineEvent("PROFILE", "administrator", {
      requiresState: false,
    }),

  // AUTHENTICATION
  PASSWORD_CHANGED:
    defineEvent("AUTHENTICATION", "administrator", {
      requiresState: false,
      severity: "WARNING",
    }),

  // SETTINGS
  PLATFORM_SETTINGS_UPDATED:
    defineEvent("SETTINGS", "platform_settings", {
      requiresState: false,
      requiresResource: false,
      severity: "WARNING",
    }),

  // SYSTEM
  OPERATION_FAILED:
    defineEvent("SYSTEM", "operation", {
      requiresState: false,
      requiresResource: false,
      outcome: "FAILURE",
      severity: "WARNING",
    }),
  ACCESS_DENIED:
    defineEvent("SYSTEM", "operation", {
      requiresState: false,
      requiresResource: false,
      outcome: "DENIED",
      severity: "WARNING",
    }),
  AUDIT_EXPORT_GENERATED:
    defineEvent("SYSTEM", "audit_export", {
      requiresState: false,
      severity: "WARNING",
    }),
  SYSTEM_MAINTENANCE_COMPLETED:
    defineEvent("SYSTEM", "system", {
      requiresState: false,
      requiresResource: false,
      allowSystemActor: true,
    }),
  SYSTEM_MAINTENANCE_FAILED:
    defineEvent("SYSTEM", "system", {
      requiresState: false,
      requiresResource: false,
      allowSystemActor: true,
      outcome: "FAILURE",
      severity: "WARNING",
    }),
} as const;

export type AuditEventName = keyof typeof AUDIT_EVENTS;

export const AUDIT_EVENT_NAMES = Object.keys(AUDIT_EVENTS) as AuditEventName[];

export const AUDIT_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "DATABASE_ERROR",
  "STORAGE_ERROR",
  "PROCESSING_ERROR",
  "EXTERNAL_SERVICE_ERROR",
  "TIMEOUT",
  "INTERNAL_ERROR",
] as const;

export type AuditErrorCode = (typeof AUDIT_ERROR_CODES)[number];
