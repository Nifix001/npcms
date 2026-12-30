"use client";

import { useState } from "react";

import Link from "next/link";

import {
  Activity,
  ArrowUpRight,
  Building2,
  CreditCard,
  Download,
  FileText,
  Fingerprint,
  ImageIcon,
  ShieldCheck,
  Upload,
  UserPlus,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import { cn } from "@/lib/utils";

import {
  ACTIVITY_MODULE_LABELS,
  formatActivityAction,
  formatActivityTimestamp,
  formatRelativeActivityTime,
} from "../utils/dashboard-operations.utils";

import type {
  DashboardActivity,
  DashboardActivityModule,
  DashboardActivityOutcome,
} from "../types/dashboard-operations.types";

const MODULE_ICONS:
  Record<DashboardActivityModule, LucideIcon> = {
    PARTICIPANTS: UserPlus,

    SCHOOLS: Building2,

    BIOMETRICS: Fingerprint,

    VERIFICATION: ShieldCheck,

    DOCUMENTS: FileText,

    PHOTOS: ImageIcon,

    IMPORTS: Upload,

    EXPORTS: Download,

    ID_CARDS: CreditCard,
  };

const OUTCOME_STYLES:
  Record<DashboardActivityOutcome, string> = {
    SUCCESS:
      "text-emerald-700 dark:text-emerald-400",

    FAILURE:
      "text-destructive",

    DENIED:
      "text-amber-600 dark:text-amber-400",
  };

const OUTCOME_LABELS:
  Record<DashboardActivityOutcome, string> = {
    SUCCESS: "Successful",

    FAILURE: "Failed",

    DENIED: "Denied",
  };

type ActivityFilter =
  | "ALL"
  | "SUCCESS"
  | "FAILURE"
  | "DENIED";

const ACTIVITY_FILTERS: {
  value: ActivityFilter;

  label: string;
}[] = [
  {
    value: "ALL",

    label: "All activity",
  },
  {
    value: "SUCCESS",

    label: "Successful",
  },
  {
    value: "FAILURE",

    label: "Failed",
  },
  {
    value: "DENIED",

    label: "Denied",
  },
];

interface DashboardActivityFeedProps {
  activities: DashboardActivity[];

  generatedAt: string;

  activityWindowDays: number;
}

export function DashboardActivityFeed({
  activities,

  generatedAt,

  activityWindowDays,
}: DashboardActivityFeedProps) {
  const [filter, setFilter] =
    useState<ActivityFilter>("ALL");

  const [expanded, setExpanded] =
    useState(false);

  const filteredActivities =
    filter === "ALL"
      ? activities
      : activities.filter(
          (activity) =>
            activity.outcome === filter
        );

  const visibleActivities =
    expanded
      ? filteredActivities
      : filteredActivities.slice(0, 5);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>
            Recent activity
          </CardTitle>

          <Link
            href="/audit-logs"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View audit logs

            <ArrowUpRight
              className="size-3"
              aria-hidden="true"
            />
          </Link>
        </div>

        <CardDescription>
          Latest operational audit events
          recorded within the last{" "}
          {activityWindowDays} days.
          Includes all editions in the selected
          geographical scope.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Filter recent activity"

            value={filter}

            className="h-9 rounded-md border bg-background px-3 text-sm"

            onChange={(event) => {
              const selected =
                ACTIVITY_FILTERS.find(
                  (item) =>
                    item.value ===
                    event.target.value
                );

              if (selected) {
                setFilter(selected.value);

                setExpanded(false);
              }
            }}
          >
            {ACTIVITY_FILTERS.map(
              (item) => (
                <option
                  key={item.value}

                  value={item.value}
                >
                  {item.label}
                </option>
              )
            )}
          </select>

          <span className="text-xs text-muted-foreground">
            {filteredActivities.length} events
          </span>
        </div>

        {visibleActivities.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
            <Activity
              className="size-8 text-muted-foreground"
              aria-hidden="true"
            />

            <p className="text-sm font-medium">
              No matching recent activity
            </p>

            <p className="text-xs text-muted-foreground">
              New authorized operational events
              will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {visibleActivities.map(
              (activity) => {
                const Icon =
                  MODULE_ICONS[
                    activity.module
                  ];

                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 py-4 first:pt-1 last:pb-1"
                  >
                    <div className="rounded-full border bg-muted/40 p-2.5">
                      <Icon
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">
                          {formatActivityAction(
                            activity.action
                          )}
                        </p>

                        <span
                          className={cn(
                            "text-xs font-medium",

                            OUTCOME_STYLES[
                              activity.outcome
                            ]
                          )}
                        >
                          {
                            OUTCOME_LABELS[
                              activity.outcome
                            ]
                          }
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {activity.stateName ??
                          "National / unassigned scope"}

                        {" · "}

                        {
                          ACTIVITY_MODULE_LABELS[
                            activity.module
                          ]
                        }
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <time
                          dateTime={
                            activity.occurredAt
                          }

                          title={
                            formatActivityTimestamp(
                              activity.occurredAt
                            ) + " WAT"
                          }

                          className="text-xs text-muted-foreground"
                        >
                          {formatRelativeActivityTime(
                            activity.occurredAt,

                            generatedAt
                          )}
                        </time>

                        {activity.severity ===
                          "CRITICAL" && (
                          <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[11px] font-medium text-destructive">
                            Critical
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}

        {filteredActivities.length > 5 && (
          <Button
            type="button"

            variant="outline"

            size="sm"

            className="w-full"

            aria-expanded={expanded}

            onClick={() => {
              setExpanded(
                (current) => !current
              );
            }}
          >
            {expanded
              ? "Show fewer activities"
              : `Show all ${filteredActivities.length} recent activities`}
          </Button>
        )}

        <p className="text-xs text-muted-foreground">
          Showing up to 15 recent audit events.
          Filters apply to these returned events.
        </p>
      </CardContent>
    </Card>
  );
}