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
  auditQueryResponseSchema,
} from "../schemas/audit-query.schema";

import {
  getAuditStartBoundary,
  getAuditEndBoundary,
} from "../utils/audit-presentation.utils";

import type {
  AuditQuery,
  AuditQueryResponse,
} from "../types/audit-query.types";

export async function getAuditLogs(
  input: AuditQuery
): Promise<AuditQueryResponse> {

  const admin = await authorizeAction(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  const query = auditQuerySchema.parse(input);

  if (
    admin.role === "STATE_ADMIN" &&
    query.stateId &&
    query.stateId !== admin.stateUuid
  ) {

    throw new Error(
      "You cannot access audit records belonging to another state."
    );

  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(

    "get_audit_logs",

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

      p_page: query.page,

      p_page_size: query.pageSize,

    }

  );

  if (error) {

    console.error(
      "Audit retrieval failed",
      { code: error.code }
    );

    throw new Error(
      "Audit records could not be retrieved."
    );

  }

  const result =
    auditQueryResponseSchema.safeParse(data);

  if (!result.success) {

    console.error(
      "Invalid audit retrieval response"
    );

    throw new Error(
      "The audit service returned an invalid response."
    );

  }

  return result.data;

}