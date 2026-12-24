"use client";

import {
  Files,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock3,
  Ban,
} from "lucide-react";

import type {
  ExportOverviewStatistics,
} from "../types/export-overview.types";

interface Props {
  statistics?: ExportOverviewStatistics;
  isLoading?: boolean;
}

const numberFormatter =
  new Intl.NumberFormat("en-NG");

export function ExportOverviewCards({
  statistics,
  isLoading = false,
}: Props) {
  const cards = [
    {
      label: "Total Exports",
      value: statistics?.total,
      icon: Files,
      iconClass:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      description: "All report requests",
    },
    {
      label: "Completed",
      value: statistics?.completed,
      icon: CheckCircle2,
      iconClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      description: "Available for download",
    },
    {
      label: "Active Jobs",
      value: statistics
        ? statistics.pending +
          statistics.processing
        : undefined,
      icon: Loader2,
      iconClass:
        "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
      description: "Pending or processing",
    },
    {
      label: "Failed",
      value: statistics?.failed,
      icon: AlertCircle,
      iconClass:
        "bg-red-500/10 text-red-600 dark:text-red-400",
      description: "Require regeneration",
    },
    {
      label: "Expired",
      value: statistics?.expired,
      icon: Clock3,
      iconClass:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      description: "Download period ended",
    },
    {
      label: "Cancelled",
      value: statistics?.cancelled,
      icon: Ban,
      iconClass:
        "bg-muted text-muted-foreground",
      description: "Cancelled requests",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article
            key={card.label}
            className="min-w-0 rounded-xl border bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {card.label}
              </p>

              <div
                className={`shrink-0 rounded-lg p-2 ${card.iconClass}`}
              >
                <Icon className="size-4" />
              </div>
            </div>

            {isLoading ? (
              <div className="mt-3 h-8 w-20 animate-pulse rounded bg-muted" />
            ) : (
              <p className="mt-3 text-2xl font-bold tabular-nums">
                {card.value === undefined
                  ? "—"
                  : numberFormatter.format(
                      card.value
                    )}
              </p>
            )}

            <p className="mt-2 text-xs text-muted-foreground">
              {card.description}
            </p>
          </article>
        );
      })}
    </div>
  );
}