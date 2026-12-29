import {
  AUDIT_EXPORT_HEADERS,
} from "../constants/audit-details.constants";

import {
  formatAuditAction,
  formatAuditActorRole,
} from "./audit-presentation.utils";

import type {
  AuditListRecord,
} from "../types/audit-query.types";

/**
 * Prevent spreadsheet formula injection.
 */
export function sanitizeSpreadsheetCell(
  value: unknown
): string {

  const text = String(value ?? "");

  if (
    /^[\s\uFEFF]*[=+\-@]/.test(text) ||
    /^[\t\r\n]/.test(text)
  ) {
    return `'${text}`;
  }

  return text;

}

export function escapeCsvCell(
  value: unknown
): string {

  const safe = sanitizeSpreadsheetCell(value);

  return `"${safe.replaceAll('"', '""')}"`;

}

export function createAuditExportRow(
  record: AuditListRecord
): string[] {

  return [

    record.eventId,

    formatAuditAction(record.action),

    record.module,

    record.outcome ?? "UNSPECIFIED",

    record.severity,

    record.actorUserId ?? "",

    formatAuditActorRole(record.actorRole),

    record.stateName ?? "",

    record.resourceType,

    record.resourceId ?? "",

    new Date(record.occurredAt).toISOString(),

    record.source,

  ].map(sanitizeSpreadsheetCell);

}

export function createAuditCsv(
  records: AuditListRecord[]
): string {

  const rows = [

    [...AUDIT_EXPORT_HEADERS],

    ...records.map(createAuditExportRow),

  ];

  return "\uFEFF" + rows
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");

}

export function createAuditExportFilename(
  format: "CSV" | "XLSX",
  date = new Date()
): string {

  const timestamp = date
    .toISOString()
    .replace(/[:.]/g, "-");

  return `NPCMS-Audit-Logs-${timestamp}.${format.toLowerCase()}`;

}

export function formatAuditFieldName(
  field: string
): string {

  const normalized = field
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ");

  return normalized.charAt(0).toUpperCase()
    + normalized.slice(1);

}