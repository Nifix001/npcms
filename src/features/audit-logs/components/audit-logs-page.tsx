import {
  AuditExportButtons,
} from "./audit-export-buttons";

import {
  AuditEventDetails,
} from "./audit-event-details";

import {
  buildAuditQueryUrl,
} from "../utils/audit-presentation.utils";

import type {
  AuditEventDetails as AuditEventDetailsData,
} from "../schemas/audit-details.schema";

import {
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";

import {
  AuditSummaryCards,
} from "./audit-summary-cards";

import {
  AuditFilters,
} from "./audit-filters";

import {
  AuditLogsTable,
} from "./audit-logs-table";

import {
  AuditTablePagination,
} from "./audit-table-pagination";

import type {
  AuditQuery,
  AuditQueryResponse,
} from "../types/audit-query.types";
import { AuditRefreshButton } from "./audit-refresh-button";

interface AuditLogsPageProps {

  query: AuditQuery;

  result: AuditQueryResponse;

  selectedEvent?: AuditEventDetailsData | null;

  eventRequested?: boolean;

}

export function AuditLogsPage({

  query,

  result,

  selectedEvent,

  eventRequested = false,

}: AuditLogsPageProps) {
  return (

    <div className="space-y-6">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div>

          <div className="flex items-center gap-3">

            <ShieldCheck className="size-7 text-primary" />

            <h1 className="text-3xl font-bold tracking-tight">
              Audit Logs
            </h1>

          </div>

          <p className="mt-2 text-sm text-muted-foreground">

            Monitor administrative activities,
            data management operations and
            platform security events.

          </p>

        </div>

        <AuditRefreshButton />
      </div>

      <AuditSummaryCards
        summary={result.summary}
      />

      <AuditExportButtons
        query={query}
        total={result.pagination.total}
      />

      {selectedEvent && (

        <AuditEventDetails
          event={selectedEvent}
          backUrl={buildAuditQueryUrl(query)}
        />

      )}

      {eventRequested && !selectedEvent && (

        <div className="rounded-xl border bg-card p-4">

          <p className="text-sm text-muted-foreground">

            The requested audit event is unavailable
            or you do not have permission to view it.

          </p>

        </div>

      )}

      {result.summary.critical > 0 && (

        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4">

          <ShieldAlert className="mt-0.5 size-5 text-red-600 dark:text-red-400" />

          <div>

            <p className="font-medium">

              {result.summary.critical} critical{" "}
              {result.summary.critical === 1
                ? "event"
                : "events"} found

            </p>

            <p className="mt-1 text-sm text-muted-foreground">

              Review critical events within your
              authorized audit history.

            </p>

          </div>

        </div>

      )}

      <AuditFilters
        query={query}
        states={result.states}
      />

      <AuditLogsTable
        records={result.records}
        query={query}
      />

      <AuditTablePagination
        query={query}
        pagination={result.pagination}
      />

      <p className="text-xs text-muted-foreground">

        Audit records are restricted by your
        administrator permissions. Summary counts
        reflect the selected filters. All displayed
        timestamps use West Africa Time (WAT).

      </p>

    </div>

  );

}