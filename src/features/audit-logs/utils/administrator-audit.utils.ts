import {
  ADMINISTRATOR_AUDIT_EVENTS,
  AUTHENTICATION_AUDIT_EVENTS,
  ADMINISTRATOR_SECURITY_AUDIT_EVENTS,
  ADMINISTRATOR_WARNING_EVENTS,
  ADMINISTRATOR_AUDIT_SOURCES,
  ADMINISTRATOR_SECURITY_AUDIT_LABELS,
  ADMINISTRATOR_SECURITY_AUDIT_DESCRIPTIONS,
  type AdministratorAuditEvent,
  type AuthenticationAuditEvent,
  type AdministratorSecurityAuditEvent,
  type AdministratorAuditCategory,
  type AdministratorAuditSource,
} from "../constants/administrator-audit.constants";

const administratorEvents = new Set<string>(
  ADMINISTRATOR_AUDIT_EVENTS
);

const authenticationEvents = new Set<string>(
  AUTHENTICATION_AUDIT_EVENTS
);

const securityEvents = new Set<string>(
  ADMINISTRATOR_SECURITY_AUDIT_EVENTS
);

const warningEvents = new Set<string>(
  ADMINISTRATOR_WARNING_EVENTS
);

const auditSources = new Set<string>(
  ADMINISTRATOR_AUDIT_SOURCES
);

export function isAdministratorAuditEvent(
  value: unknown
): value is AdministratorAuditEvent {
  return (
    typeof value === "string" &&
    administratorEvents.has(value)
  );
}

export function isAuthenticationAuditEvent(
  value: unknown
): value is AuthenticationAuditEvent {
  return (
    typeof value === "string" &&
    authenticationEvents.has(value)
  );
}

export function isAdministratorSecurityAuditEvent(
  value: unknown
): value is AdministratorSecurityAuditEvent {
  return (
    typeof value === "string" &&
    securityEvents.has(value)
  );
}

export function isAdministratorAuditSource(
  value: unknown
): value is AdministratorAuditSource {
  return (
    typeof value === "string" &&
    auditSources.has(value)
  );
}

export function getAdministratorAuditCategory(
  action: string
): AdministratorAuditCategory | "UNKNOWN" {
  if (action === "ADMIN_PROFILE_UPDATED") {
    return "PROFILE";
  }

  if (authenticationEvents.has(action)) {
    return "AUTHENTICATION";
  }

  if (administratorEvents.has(action)) {
    return "ADMINISTRATORS";
  }

  return "UNKNOWN";
}

export function getAdministratorAuditLabel(
  action: string
): string {
  if (!isAdministratorSecurityAuditEvent(action)) {
    return "Administrator security activity";
  }

  return ADMINISTRATOR_SECURITY_AUDIT_LABELS[action];
}

export function getAdministratorAuditDescription(
  action: string
): string {
  if (!isAdministratorSecurityAuditEvent(action)) {
    return "An administrator security activity was recorded.";
  }

  return ADMINISTRATOR_SECURITY_AUDIT_DESCRIPTIONS[action];
}

export function getAdministratorAuditSeverity(
  action: string
): "INFO" | "WARNING" | null {
  if (!isAdministratorSecurityAuditEvent(action)) {
    return null;
  }

  return warningEvents.has(action)
    ? "WARNING"
    : "INFO";
}

export function isAdministratorAssignmentEvent(
  action: string
): boolean {
  return (
    action === "ADMIN_ROLE_CHANGED" ||
    action === "ADMIN_STATE_REASSIGNED"
  );
}

export function isAdministratorAccountStatusEvent(
  action: string
): boolean {
  return (
    action === "ADMIN_ACCOUNT_ACTIVATED" ||
    action === "ADMIN_ACCOUNT_DEACTIVATED"
  );
}

export function isAdministratorInvitationEvent(
  action: string
): boolean {
  return (
    action === "ADMIN_INVITATION_CREATED" ||
    action === "ADMIN_INVITATION_STATUS_CHANGED"
  );
}

export function getAdministratorAuditSourceLabel(
  source: string
): string {
  switch (source) {
    case "CENTRALIZED":
      return "Centralized audit log";

    case "ADMINISTRATOR_ACTIVITY":
      return "Administrator activity history";

    case "SUPABASE_AUTH":
      return "Authentication provider";

    default:
      return "Unknown audit source";
  }
}

export function getAdministratorAuditRecordKey(
  source: AdministratorAuditSource,
  id: string
): string {
  return `${source}:${id}`;
}