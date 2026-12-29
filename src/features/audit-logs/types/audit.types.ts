import type {
  Database,
} from "../../../types/database.types";

export type AuditModule =
  Database["public"]["Enums"]["audit_module"];

export type AuditOutcome =
  Database["public"]["Enums"]["audit_outcome"];

export type AuditSeverity =
  Database["public"]["Enums"]["audit_severity"];

export type AuditActorRole =
  Database["public"]["Enums"]["admin_role"];

export type AuditLogRow =
  Database["public"]["Tables"]["audit_logs"]["Row"];

export interface AuditMetadata {

  recordCount?: number;

  successCount?: number;

  failureCount?: number;

  skippedCount?: number;

  durationMs?: number;

  previousVersion?: number;

  newVersion?: number;

  previousStatus?: string;

  newStatus?: string;

  status?: string;

  reasonCode?: string;

  errorCode?: string;

  format?: string;

  source?: string;

  scope?: string;

  documentType?: string;

  biometricType?: string;

  jobId?: string | null;

  previousStateId?: string | null;

  newStateId?: string | null;

  reused?: boolean;

  bulk?: boolean;

  previousActive?: boolean;

  newActive?: boolean;

}

/**
 * Internal audit event contract.
 *
 * This is not a public server action request.
 * Actor identity must be derived by trusted
 * server-side or database recording infrastructure.
 */

export interface AuditEventInput {

  eventId?: string;

  requestId?: string | null;

  module: AuditModule;

  action: string;

  outcome: AuditOutcome;

  severity: AuditSeverity;

  stateId?: string | null;

  resourceType: string;

  resourceId?: string | null;

  changedFields: string[];

  metadata: AuditMetadata;

}

export interface AuditLogRecord {

  id: string;

  eventId: string;

  requestId: string | null;

  module: AuditModule;

  action: string;

  outcome: AuditOutcome;

  severity: AuditSeverity;

  actorUserId: string | null;

  actorRole: AuditActorRole | null;

  actorStateId: string | null;

  stateId: string | null;

  resourceType: string;

  resourceId: string | null;

  changedFields: string[];

  metadata: AuditMetadata;

  occurredAt: string;

  recordedAt: string;

}