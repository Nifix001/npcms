import { Suspense } from "react";

import Link from "next/link";

import { redirect } from "next/navigation";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  auditQuerySchema,
} from "@/features/audit-logs/schemas/audit-query.schema";

import {
  getAuditLogs,
} from "@/features/audit-logs/services/audit-query.service";

import {
  AuditLogsPage,
} from "@/features/audit-logs/components/audit-logs-page";

import {
  AuditLogsSkeleton,
} from "@/features/audit-logs/components/audit-logs-skeleton";

import {
  buildAuditQueryUrl,
} from "@/features/audit-logs/utils/audit-presentation.utils";

import {
  AUDIT_QUERY_LIMITS,
} from "@/features/audit-logs/constants/audit-query.constants";

import type {
  AuditSearchParams,
} from "@/features/audit-logs/types/audit-query.types";

import {
  auditEventIdentifierSchema,
} from "@/features/audit-logs/schemas/audit-details.schema";

import {
  getAuditEventDetails,
} from "@/features/audit-logs/services/audit-details.service";

interface AuditLogsRouteProps {

  searchParams: Promise<AuditSearchParams>;

}

async function AuditLogsContent({
  searchParams,
}: AuditLogsRouteProps) {

  await requirePermission(
    PERMISSIONS.AUDIT_LOGS_VIEW
  );

  const rawParams = await searchParams;

  const parsed = auditQuerySchema.safeParse(
    rawParams
  );

  if (!parsed.success) {

    return (

      <div className="space-y-4 rounded-xl border bg-card p-6">

        <h1 className="text-xl font-semibold">
          Invalid audit filters
        </h1>

        <p className="text-sm text-muted-foreground">

          Check your date range, administrator ID
          and selected filter values.

        </p>

        <Link
          href="/audit-logs"
          className="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >

          Reset audit filters

        </Link>

      </div>

    );

  }

  const query = parsed.data;

  const result = await getAuditLogs(query);

  const lastPage = Math.min(
    result.pagination.totalPages,
    AUDIT_QUERY_LIMITS.MAX_PAGE
  );

  if (query.page > lastPage) {

    redirect(
      buildAuditQueryUrl(query, {
        page: lastPage,
      })
    );

  }

  const eventRequested = Boolean(
    rawParams.eventId ||
    rawParams.eventSource
  );

  const eventIdentifier =
    auditEventIdentifierSchema.safeParse({

      id: rawParams.eventId,

      source: rawParams.eventSource,

    });

  const selectedEvent =
    eventIdentifier.success

      ? await getAuditEventDetails(
        eventIdentifier.data
      )

      : null;

  return (

    <AuditLogsPage
      query={query}
      result={result}
      selectedEvent={selectedEvent}
      eventRequested={eventRequested}
    />

  );

}

export default function AuditLogsRoute(
  props: AuditLogsRouteProps
) {

  return (

    <Suspense fallback={<AuditLogsSkeleton />}>

      <AuditLogsContent {...props} />

    </Suspense>

  );

}