import Link from "next/link";

import {
  ArrowLeft,
  ClipboardList,
  ShieldCheck,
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
  formatAuditActorRole,
  formatAuditTimestamp,
} from "../utils/audit-presentation.utils";

import {
  formatAuditFieldName,
} from "../utils/audit-export.utils";

import type {
  AuditEventDetails as AuditEventDetailsData,
} from "../schemas/audit-details.schema";

interface AuditEventDetailsProps {

  event: AuditEventDetailsData;

  backUrl: string;

}

export function AuditEventDetails({
  event,
  backUrl,
}: AuditEventDetailsProps) {

  const fields = [

    {
      label: "Module",
      value: AUDIT_MODULE_LABELS[event.module],
    },

    {
      label: "Outcome",
      value: AUDIT_QUERY_OUTCOME_LABELS[
        event.outcome ?? "UNSPECIFIED"
      ],
    },

    {
      label: "Severity",
      value: AUDIT_SEVERITY_LABELS[event.severity],
    },

    {
      label: "Administrator role",
      value: formatAuditActorRole(event.actorRole),
    },

    {
      label: "Administrator ID",
      value: event.actorUserId,
    },

    {
      label: "Affected state",
      value: event.stateName,
    },

    {
      label: "State ID",
      value: event.stateId,
    },

    {
      label: "Resource type",
      value: event.resourceType,
    },

    {
      label: "Resource ID",
      value: event.resourceId,
    },

    {
      label: "Event ID",
      value: event.eventId,
    },

    {
      label: "Request ID",
      value: event.requestId,
    },

    {
      label: "Occurred at (WAT)",
      value: formatAuditTimestamp(
        event.occurredAt
      ),
    },

    {
      label: "Recorded at (WAT)",
      value: event.recordedAt
        ? formatAuditTimestamp(event.recordedAt)
        : null,
    },

    {
      label: "Audit source",
      value: AUDIT_QUERY_SOURCE_LABELS[
        event.source
      ],
    },

  ];

  const metadata = Object.entries(
    event.metadata
  );

  return (

    <section
      id="audit-event-details"
      className="space-y-6 rounded-xl border bg-card p-6"
    >

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <ClipboardList className="size-6 text-primary" />

          <div>

            <h2 className="text-xl font-semibold">
              Audit event details
            </h2>

            <p className="text-sm text-muted-foreground">

              {formatAuditAction(event.action)}

            </p>

          </div>

        </div>

        <Link
          href={backUrl}
          className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted"
        >

          <ArrowLeft className="size-4" />

          Close details

        </Link>

      </div>

      <dl className="grid gap-4 sm:grid-cols-2">

        {fields.map((field) => (

          <div
            key={field.label}
            className="rounded-lg border p-3"
          >

            <dt className="text-xs font-medium text-muted-foreground">

              {field.label}

            </dt>

            <dd className="mt-1 break-all text-sm font-medium">

              {field.value ?? "Not recorded"}

            </dd>

          </div>

        ))}

      </dl>

      <div className="space-y-3">

        <h3 className="font-semibold">
          Changed fields
        </h3>

        {event.changedFields.length === 0 ? (

          <p className="text-sm text-muted-foreground">

            No changed fields recorded.

          </p>

        ) : (

          <div className="flex flex-wrap gap-2">

            {event.changedFields.map((field) => (

              <span
                key={field}
                className="rounded-md border bg-muted/40 px-3 py-1 text-sm"
              >

                {formatAuditFieldName(field)}

              </span>

            ))}

          </div>

        )}

      </div>

      <div className="space-y-3">

        <h3 className="font-semibold">
          Event metadata
        </h3>

        {metadata.length === 0 ? (

          <p className="text-sm text-muted-foreground">

            No additional metadata recorded.

          </p>

        ) : (

          <dl className="divide-y rounded-lg border">

            {metadata.map(([key, value]) => (

              <div
                key={key}
                className="flex flex-wrap justify-between gap-2 p-3 text-sm"
              >

                <dt className="text-muted-foreground">

                  {formatAuditFieldName(key)}

                </dt>

                <dd className="break-all font-medium">

                  {value === null
                    ? "Not recorded"
                    : String(value)}

                </dd>

              </div>

            ))}

          </dl>

        )}

      </div>

      <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">

        <ShieldCheck className="size-4 shrink-0" />

        Confidential values, authentication
        payloads and biometric data are excluded
        from audit event details.

      </div>

    </section>

  );

}