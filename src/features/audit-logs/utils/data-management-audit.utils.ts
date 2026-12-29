import {
  IMPORT_AUDIT_EVENTS,
  PHOTO_AUDIT_EVENTS,
  EXPORT_AUDIT_EVENTS,
  DOCUMENT_AUDIT_EVENTS,
  ID_CARD_AUDIT_EVENTS,
  DATA_MANAGEMENT_AUDIT_EVENTS,
  DATA_MANAGEMENT_AUDIT_LABELS,
  DATA_MANAGEMENT_AUDIT_DESCRIPTIONS,
  DATA_MANAGEMENT_FAILURE_EVENTS,
  DATA_MANAGEMENT_WARNING_EVENTS,
  type DataManagementAuditEvent,
  type DataManagementAuditCategory,
} from "../constants/data-management-audit.constants";

const allEvents = new Set<string>(
  DATA_MANAGEMENT_AUDIT_EVENTS
);

const importEvents = new Set<string>(
  IMPORT_AUDIT_EVENTS
);

const photoEvents = new Set<string>(
  PHOTO_AUDIT_EVENTS
);

const exportEvents = new Set<string>(
  EXPORT_AUDIT_EVENTS
);

const documentEvents = new Set<string>(
  DOCUMENT_AUDIT_EVENTS
);

const idCardEvents = new Set<string>(
  ID_CARD_AUDIT_EVENTS
);

const failureEvents = new Set<string>(
  DATA_MANAGEMENT_FAILURE_EVENTS
);

const warningEvents = new Set<string>(
  DATA_MANAGEMENT_WARNING_EVENTS
);

export function isDataManagementAuditEvent(
  value: unknown
): value is DataManagementAuditEvent {
  return (
    typeof value === "string" &&
    allEvents.has(value)
  );
}

export function getDataManagementAuditCategory(
  action: string
): DataManagementAuditCategory | "UNKNOWN" {
  if (importEvents.has(action)) {
    return "IMPORTS";
  }

  if (photoEvents.has(action)) {
    return "PHOTOS";
  }

  if (exportEvents.has(action)) {
    return "EXPORTS";
  }

  if (documentEvents.has(action)) {
    return "DOCUMENTS";
  }

  if (idCardEvents.has(action)) {
    return "ID_CARDS";
  }

  return "UNKNOWN";
}

export function getDataManagementAuditLabel(
  action: string
): string {
  if (!isDataManagementAuditEvent(action)) {
    return "Data management activity";
  }

  return DATA_MANAGEMENT_AUDIT_LABELS[action];
}

export function getDataManagementAuditDescription(
  action: string
): string {
  if (!isDataManagementAuditEvent(action)) {
    return "A data management activity was recorded.";
  }

  return DATA_MANAGEMENT_AUDIT_DESCRIPTIONS[action];
}

export function isDataManagementFailureEvent(
  action: string
): boolean {
  return failureEvents.has(action);
}

export function getDataManagementExpectedOutcome(
  action: string
): "SUCCESS" | "FAILURE" | null {
  if (!isDataManagementAuditEvent(action)) {
    return null;
  }

  return failureEvents.has(action)
    ? "FAILURE"
    : "SUCCESS";
}

export function getDataManagementMinimumSeverity(
  action: string
): "INFO" | "WARNING" | null {
  if (!isDataManagementAuditEvent(action)) {
    return null;
  }

  return warningEvents.has(action)
    ? "WARNING"
    : "INFO";
}

export function isPartialCompletionEvent(
  action: string
): boolean {
  return (
    action === "IMPORT_JOB_PARTIALLY_COMPLETED" ||
    action === "PHOTO_UPLOAD_JOB_PARTIALLY_COMPLETED"
  );
}

export function isDataManagementCancellationEvent(
  action: string
): boolean {
  return (
    action === "IMPORT_JOB_CANCELLED" ||
    action === "PHOTO_UPLOAD_JOB_CANCELLED" ||
    action === "EXPORT_JOB_CANCELLED"
  );
}

export function isDataManagementJobEvent(
  action: string
): boolean {
  if (!isDataManagementAuditEvent(action)) {
    return false;
  }

  return (
    action.startsWith("IMPORT_JOB_") ||
    action.startsWith("PHOTO_UPLOAD_JOB_") ||
    action.startsWith("EXPORT_JOB_")
  );
}