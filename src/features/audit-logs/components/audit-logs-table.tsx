import Link from "next/link";

import { Eye } from "lucide-react";

import {
  buildAuditQueryUrl,
} from "../utils/audit-presentation.utils";

import type {
  AuditQuery,
} from "../types/audit-query.types";

import {
  ClipboardList,
} from "lucide-react";

import {
  AUDIT_MODULE_LABELS,
  AUDIT_SEVERITY_LABELS,
} from "../constants/audit.constants";

import {
  AUDIT_QUERY_SOURCE_LABELS,
  AUDIT_QUERY_OUTCOME_LABELS,
} from "../constants/audit-query.constants";

import {
  formatAuditAction,
  formatAuditTimestamp,
  formatAuditActorRole,
  getAuditRecordKey,
} from "../utils/audit-presentation.utils";

import type {
  AuditListRecord,
} from "../types/audit-query.types";

interface AuditLogsTableProps {

  records: AuditListRecord[];

  query: AuditQuery;

}

const outcomeClasses = {

  SUCCESS:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",

  FAILURE:
    "bg-red-500/10 text-red-700 dark:text-red-400",

  DENIED:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",

  UNSPECIFIED:
    "bg-muted text-muted-foreground",

} as const;

const severityClasses = {

  INFO:
    "bg-blue-500/10 text-blue-700 dark:text-blue-400",

  WARNING:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",

  CRITICAL:
    "bg-red-500/10 text-red-700 dark:text-red-400",

} as const;

const badgeClass =
  "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium";

export function AuditLogsTable({
  records,
  query,
}: AuditLogsTableProps) {

  if (records.length === 0) {

    return (

      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">

        <ClipboardList className="mb-4 size-10 text-muted-foreground" />

        <h3 className="font-semibold">
          No audit records found
        </h3>

        <p className="mt-2 max-w-md text-sm text-muted-foreground">

          No permitted audit records match the
          selected filters. Try changing your
          search or date range.

        </p>

      </div>

    );

  }

  return (

    <div className="overflow-hidden rounded-xl border bg-card">

      <div className="border-b p-5">

        <h2 className="font-semibold">
          Audit activity
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Platform activity ordered by most recent event.
        </p>

      </div>

      <div className="overflow-x-auto">

        <table className="w-full min-w-262.5 text-left text-sm">

          <thead className="border-b bg-muted/40 text-muted-foreground">

            <tr>

              {[
                "Activity",
                "Administrator",
                "State",
                "Outcome",
                "Severity",
                "Date and time (WAT)",
                "Source",
              ].map((heading) => (

                <th
                  key={heading}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 font-medium"
                >

                  {heading}

                </th>

              ))}

            </tr>

          </thead>

          <tbody className="divide-y">

            {records.map((record) => {

              const outcome =
                record.outcome ?? "UNSPECIFIED";

              return (

                <tr
                  key={getAuditRecordKey(record)}
                  className="transition-colors hover:bg-muted/30"
                >

                  <td className="px-4 py-4 align-top">

                    <p className="font-medium">

                      {formatAuditAction(record.action)}

                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">

                      {AUDIT_MODULE_LABELS[record.module]}

                    </p>

                    {record.resourceId && (

                      <p
                        title={record.resourceId}
                        className="mt-1 font-mono text-xs text-muted-foreground"
                      >

                        {record.resourceId.slice(0, 8)}…

                      </p>

                    )}

                  </td>

                  <td className="px-4 py-4 align-top">

                    <p className="font-medium">

                      {formatAuditActorRole(
                        record.actorRole
                      )}

                    </p>

                    {record.actorUserId ? (

                      <p
                        title={record.actorUserId}
                        className="mt-1 font-mono text-xs text-muted-foreground"
                      >

                        {record.actorUserId.slice(0, 8)}…

                      </p>

                    ) : (

                      <p className="mt-1 text-xs text-muted-foreground">
                        Actor not recorded
                      </p>

                    )}

                  </td>

                  <td className="px-4 py-4 align-top">

                    {record.stateName ??
                      (record.stateId
                        ? "State unavailable"
                        : "Not state-specific")}

                  </td>

                  <td className="px-4 py-4 align-top">

                    <span
                      className={`${badgeClass} ${outcomeClasses[outcome]}`}
                    >

                      {AUDIT_QUERY_OUTCOME_LABELS[outcome]}

                    </span>

                  </td>

                  <td className="px-4 py-4 align-top">

                    <span
                      className={`${badgeClass} ${severityClasses[record.severity]}`}
                    >

                      {AUDIT_SEVERITY_LABELS[record.severity]}

                    </span>

                  </td>

                  <td className="whitespace-nowrap px-4 py-4 align-top">

                    {formatAuditTimestamp(
                      record.occurredAt
                    )}

                  </td>

                  <td className="px-4 py-4 align-top text-xs text-muted-foreground">

                    {AUDIT_QUERY_SOURCE_LABELS[record.source]}

                  </td>
                  <td className="px-4 py-4 align-top">

                    <Link
                      href={
                        `${buildAuditQueryUrl(query)}` +
                        `&eventId=${encodeURIComponent(record.id)}` +
                        `&eventSource=${encodeURIComponent(record.source)}` +
                        "#audit-event-details"
                      }
                      className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium hover:bg-muted"
                    >

                      <Eye className="size-4" />

                      View details

                    </Link>

                  </td>

                </tr>

              );

            })}

          </tbody>

        </table>

      </div>

    </div>

  );

}