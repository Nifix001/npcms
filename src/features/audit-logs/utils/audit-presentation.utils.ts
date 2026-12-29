import {
  AUDIT_DISPLAY_TIMEZONE,
  AUDIT_QUERY_ROUTE,
} from "../constants/audit-query.constants";

import {
  isAdministratorSecurityAuditEvent,
  getAdministratorAuditLabel,
} from "./administrator-audit.utils";

import {
  isDataManagementAuditEvent,
  getDataManagementAuditLabel,
} from "./data-management-audit.utils";

import {
  isBiometricVerificationAuditEvent,
  getBiometricVerificationAuditLabel,
} from "./biometric-verification-audit.utils";

import type {
  AuditQuery,
  AuditListRecord,
} from "../types/audit-query.types";

export function formatAuditAction(
  action: string
): string {

  if (isAdministratorSecurityAuditEvent(action)) {
    return getAdministratorAuditLabel(action);
  }

  if (isDataManagementAuditEvent(action)) {
    return getDataManagementAuditLabel(action);
  }

  if (isBiometricVerificationAuditEvent(action)) {
    return getBiometricVerificationAuditLabel(action);
  }

  const normalized = action
    .replaceAll("_", " ")
    .toLowerCase();

  return normalized.charAt(0).toUpperCase()
    + normalized.slice(1);

}

export function formatAuditTimestamp(
  timestamp: string
): string {

  return new Intl.DateTimeFormat("en-GB", {

    timeZone: AUDIT_DISPLAY_TIMEZONE,

    day: "2-digit",

    month: "short",

    year: "numeric",

    hour: "2-digit",

    minute: "2-digit",

    second: "2-digit",

    hour12: false,

  }).format(new Date(timestamp));

}

export function formatAuditActorRole(
  role: AuditListRecord["actorRole"]
): string {

  switch (role) {

    case "SUPER_ADMIN":
      return "Super administrator";

    case "NATIONAL_ADMIN":
      return "National administrator";

    case "STATE_ADMIN":
      return "State administrator";

    default:
      return "Role not recorded";

  }

}

export function getAuditRecordKey(
  record: AuditListRecord
): string {

  return `${record.source}:${record.id}`;

}

export function buildAuditQueryUrl(
  query: AuditQuery,
  changes: Partial<AuditQuery> = {}
): string {

  const merged = {
    ...query,
    ...changes,
  };

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(merged)) {

    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {

      params.set(key, String(value));

    }

  }

  const serialized = params.toString();

  return serialized
    ? `${AUDIT_QUERY_ROUTE}?${serialized}`
    : AUDIT_QUERY_ROUTE;

}

/**
 * Convert a Nigerian calendar date to the
 * beginning of that date in UTC.
 *
 * Nigeria uses UTC+01:00 throughout the year.
 */
export function getAuditStartBoundary(
  date: string
): string {

  return new Date(
    `${date}T00:00:00+01:00`
  ).toISOString();

}

/**
 * Convert an inclusive end date into an
 * exclusive next-day boundary.
 */
export function getAuditEndBoundary(
  date: string
): string {

  const boundary = new Date(
    getAuditStartBoundary(date)
  );

  boundary.setUTCDate(
    boundary.getUTCDate() + 1
  );

  return boundary.toISOString();

}