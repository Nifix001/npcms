"use client";

import {
  useState,
} from "react";

import {
  History,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  ShieldX,
  Clock3,
  RefreshCw,
  CreditCard,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import type {
  IdCardStatus,
} from "../types/id-card.types";

import type {
  ParticipantIdCardLifecycle,
  IdCardLifecycleCard,
} from "../types/id-card-lifecycle.types";

const statusStyles:
  Record<IdCardStatus, string> = {
    ACTIVE:
      "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",

    REVOKED:
      "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",

    SUPERSEDED:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",

    EXPIRED:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  };

function formatDateTime(
  value: string
): string {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }
  ).format(new Date(value));
}

function formatEventType(
  eventType: string
): string {
  return eventType
    .toLowerCase()
    .split("_")
    .map(
      (part) =>
        part.charAt(0).toUpperCase() +
        part.slice(1)
    )
    .join(" ");
}

export function IdCardLifecycleStatus({
  status,
}: {
  status: IdCardStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      {formatEventType(status)}
    </span>
  );
}

function StatusIcon({
  status,
}: {
  status: IdCardStatus;
}) {
  if (status === "ACTIVE") {
    return (
      <ShieldCheck className="h-5 w-5 text-green-600" />
    );
  }

  if (status === "REVOKED") {
    return (
      <ShieldX className="h-5 w-5 text-red-600" />
    );
  }

  if (status === "EXPIRED") {
    return (
      <Clock3 className="h-5 w-5 text-amber-600" />
    );
  }

  return (
    <RefreshCw className="h-5 w-5 text-muted-foreground" />
  );
}

function HistoryCard({
  card,
}: {
  card: IdCardLifecycleCard;
}) {
  const [expanded, setExpanded] =
    useState(false);

  return (
    <article className="rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-muted p-2">
          <StatusIcon
            status={card.status}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold">
              Version{" "}
              {String(card.version).padStart(
                2,
                "0"
              )}
            </h4>

            <IdCardLifecycleStatus
              status={card.status}
            />
          </div>

          <p className="mt-1 break-all text-sm font-medium">
            {card.cardNumber}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Issued{" "}
            {formatDateTime(
              card.issuedAt
            )}{" "}
            WAT
          </p>

          {card.replacementReason && (
            <p className="mt-3 wrap-break-word text-sm">
              <span className="font-medium">
                Replacement reason:
              </span>{" "}

              {card.replacementReason}
            </p>
          )}

          {card.invalidationReason && (
            <p className="mt-2 wrap-break-word text-sm text-muted-foreground">
              <span className="font-medium">
                Invalidation reason:
              </span>{" "}

              {card.invalidationReason}
            </p>
          )}

          {card.invalidatedAt && (
            <p className="mt-1 text-xs text-muted-foreground">
              Invalidated{" "}
              {formatDateTime(
                card.invalidatedAt
              )}{" "}
              WAT
            </p>
          )}
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="mt-3"
        aria-expanded={expanded}
        onClick={() =>
          setExpanded(
            (previous) => !previous
          )
        }
      >
        {expanded ? (
          <ChevronUp className="mr-2 h-4 w-4" />
        ) : (
          <ChevronDown className="mr-2 h-4 w-4" />
        )}

        {expanded
          ? "Hide activity"
          : `View activity (${card.events.length})`}
      </Button>

      {expanded && (
        <div className="mt-3 space-y-4 border-t pt-4">
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>
              Issuing administrator ID:
            </p>

            <p className="break-all font-mono">
              {card.issuedBy}
            </p>
          </div>

          {card.events.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No activity recorded.
            </p>
          )}

          {card.events.map((event) => (
            <div
              key={event.eventId}
              className="border-l-2 border-muted pl-3"
            >
              <p className="text-sm font-medium">
                {formatEventType(
                  event.eventType
                )}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {formatDateTime(
                  event.createdAt
                )}{" "}
                WAT
              </p>

              {event.reason && (
                <p className="mt-1 wrap-break-word text-sm">
                  {event.reason}
                </p>
              )}

              <p className="mt-1 break-all text-xs text-muted-foreground">
                Actor:{" "}
                {event.performedBy ??
                  "System"}
              </p>
            </div>
          ))}

          {card.events.length === 100 && (
            <p className="text-xs text-muted-foreground">
              Showing up to 100 recent
              events for this card.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export function IdCardLifecycleHistory({
  lifecycle,
}: {
  lifecycle: ParticipantIdCardLifecycle;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5" />

          <h3 className="font-semibold">
            ID Card History
          </h3>
        </div>

        <span className="text-sm text-muted-foreground">
          {lifecycle.totalCards}{" "}
          {lifecycle.totalCards === 1
            ? "card"
            : "cards"}
        </span>
      </div>

      {lifecycle.cards.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <CreditCard className="mx-auto h-9 w-9 text-muted-foreground" />

          <p className="mt-3 text-sm font-medium">
            No ID card history
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Issued cards will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {lifecycle.cards.map(
            (card) => (
              <HistoryCard
                key={card.cardId}
                card={card}
              />
            )
          )}
        </div>
      )}

      {lifecycle.totalCards >
        lifecycle.cards.length && (
        <p className="text-xs text-muted-foreground">
          Showing the latest{" "}
          {lifecycle.cards.length}{" "}
          card versions. Older records
          remain in the database.
        </p>
      )}
    </section>
  );
}