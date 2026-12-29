import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  auditQuerySchema,
} from "../schemas/audit-query.schema";

import {
  auditExportSnapshotSchema,
} from "../schemas/audit-security.schema";

import {
  AUDIT_SECURITY_MESSAGES,
} from "../constants/audit-security.constants";

import {
  getAuditStartBoundary,
  getAuditEndBoundary,
} from "../utils/audit-presentation.utils";

import type {
  AuditQuery,
  AuditListRecord,
} from "../types/audit-query.types";

export class AuditSnapshotError extends Error {

  constructor(

    message: string,

    public readonly status:
      403 | 409 | 429 | 500

  ) {

    super(message);

    this.name = "AuditSnapshotError";

  }

}

export async function getAuditExportSnapshot(
  input: AuditQuery
): Promise<AuditListRecord[]> {

  const admin = await authorizeAction(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  const query = auditQuerySchema.parse(input);

  if (

    admin.role === "STATE_ADMIN" &&

    query.stateId &&

    query.stateId !== admin.stateUuid

  ) {

    throw new AuditSnapshotError(

      AUDIT_SECURITY_MESSAGES.EXPORT_ACCESS_DENIED,

      403

    );

  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(

    "get_audit_export_snapshot",

    {

      p_search: query.search,

      p_module: query.module,

      p_outcome: query.outcome,

      p_severity: query.severity,

      p_state_id: query.stateId,

      p_actor_id: query.actorId,

      p_from: query.from
        ? getAuditStartBoundary(query.from)
        : undefined,

      p_to: query.to
        ? getAuditEndBoundary(query.to)
        : undefined,

    }

  );

  if (error) {

    if (error.code === "P0001") {

      throw new AuditSnapshotError(

        AUDIT_SECURITY_MESSAGES.EXPORT_RATE_LIMITED,

        429

      );

    }

    if (error.code === "42501") {

      throw new AuditSnapshotError(

        AUDIT_SECURITY_MESSAGES.EXPORT_ACCESS_DENIED,

        403

      );

    }

    console.error(

      "[NPCMS_AUDIT] Snapshot retrieval failed",

      { code: error.code }

    );

    throw new AuditSnapshotError(

      AUDIT_SECURITY_MESSAGES.EXPORT_RETRIEVAL_FAILED,

      500

    );

  }

  const parsed =
    auditExportSnapshotSchema.safeParse(data);

  if (!parsed.success) {

    throw new AuditSnapshotError(

      AUDIT_SECURITY_MESSAGES.INVALID_SNAPSHOT,

      500

    );

  }

  if (parsed.data.exceedsLimit) {

    throw new AuditSnapshotError(

      AUDIT_SECURITY_MESSAGES.EXPORT_LIMIT_EXCEEDED,

      409

    );

  }

  return parsed.data.records;

}