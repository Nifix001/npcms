"use client";

import {
  FileText,
  ShieldCheck,
  Clock3,
  LockKeyhole,
  ArrowRight,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  EXPORT_REPORT_LABELS,
} from "../constants/export.constants";

import {
  ExportJobStatusBadge,
} from "./export-job-status-badge";

import type {
  ExportOverview,
} from "../types/export-overview.types";

interface Props {
  overview: ExportOverview;
  canCreate: boolean;
  onGenerate: () => void;
  onViewHistory: () => void;
}

const dateFormatter =
  new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });

export function ExportOverviewPanel({
  overview,
  canCreate,
  onGenerate,
  onViewHistory,
}: Props) {
  const { statistics, recentJobs } =
    overview;

  const activity = [
    {
      label: "Completed",
      value: statistics.completed,
      color: "bg-emerald-500",
    },
    {
      label: "Processing",
      value: statistics.processing,
      color: "bg-blue-500",
    },
    {
      label: "Pending",
      value: statistics.pending,
      color: "bg-indigo-500",
    },
    {
      label: "Failed",
      value: statistics.failed,
      color: "bg-red-500",
    },
    {
      label: "Expired",
      value: statistics.expired,
      color: "bg-amber-500",
    },
    {
      label: "Cancelled",
      value: statistics.cancelled,
      color: "bg-slate-400",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-5 rounded-xl border bg-card p-5">
          <div>
            <h3 className="font-semibold">
              Export Activity
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Distribution of your report requests.
            </p>
          </div>

          {activity.map((item) => {
            const percentage =
              statistics.total > 0
                ? (
                    item.value /
                    statistics.total
                  ) * 100
                : 0;

            return (
              <div
                key={item.label}
                className="space-y-2"
              >
                <div className="flex items-center justify-between text-sm">
                  <span>
                    {item.label}
                  </span>

                  <span className="tabular-nums text-muted-foreground">
                    {item.value} (
                    {percentage.toFixed(1)}%)
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={item.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    Math.round(percentage)
                  }
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <section className="space-y-4 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">
                Recent Exports
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Your latest report requests.
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onViewHistory}
            >
              View history

              <ArrowRight className="ml-2 size-4" />
            </Button>
          </div>

          {recentJobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <FileText className="size-10 text-muted-foreground" />

              <p className="text-sm font-medium">
                No export requests yet
              </p>

              <p className="text-xs text-muted-foreground">
                Generated reports will appear here.
              </p>

              {canCreate && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onGenerate}
                >
                  Generate first report
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 rounded-lg bg-muted p-2">
                      <FileText className="size-5 text-muted-foreground" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {
                          EXPORT_REPORT_LABELS[
                            job.report_type
                          ]
                        }
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {job.file_format}
                        {" · "}
                        {
                          dateFormatter.format(
                            new Date(job.created_at)
                          )
                        }
                      </p>
                    </div>
                  </div>

                  <ExportJobStatusBadge
                    status={job.status}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h3 className="font-semibold">
          Report Security
        </h3>

        <div className="mt-4 grid gap-5 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <LockKeyhole className="mt-1 size-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-medium">
                Private Storage
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Generated reports are stored in a
                private storage bucket.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock3 className="mt-1 size-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-medium">
                24-hour Availability
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Report downloads expire after
                24 hours. Generate a new report
                when required.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 size-5 shrink-0 text-primary" />

            <div>
              <p className="text-sm font-medium">
                Authorized Access
              </p>

              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Access is restricted by administrator
                permissions, ownership and state scope.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}