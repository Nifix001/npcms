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
  auditEventIdentifierSchema,
  auditEventDetailsSchema,
  type AuditEventIdentifier,
  type AuditEventDetails,
} from "../schemas/audit-details.schema";

export async function getAuditEventDetails(
  input: AuditEventIdentifier
): Promise<AuditEventDetails | null> {

  await authorizeAction(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  const identifier =
    auditEventIdentifierSchema.parse(input);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_audit_event_details",
    {
      p_source: identifier.source,
      p_id: identifier.id,
    }
  );

  if (error) {

    console.error(
      "Audit details retrieval failed",
      { code: error.code }
    );

    throw new Error(
      "Unable to retrieve audit event details."
    );

  }

  if (data === null) {
    return null;
  }

  return auditEventDetailsSchema.parse(data);

}