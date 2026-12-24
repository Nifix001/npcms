"use client";

import { useState, useEffect } from "react";

import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { toast } from "sonner";

import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";

import {
  useExportJobs,
  useCancelExportJob,
  exportJobKeys,
} from "../hooks/use-export-jobs";

import {
  EXPORT_REPORT_LABELS,
  EXPORT_FORMAT_LABELS,
  EXPORT_JOB_STATUSES,
  EXPORT_STATUS_LABELS,
} from "../constants/export.constants";

import type {
  ExportJobStatus,
} from "../types/export-job.types";

import {
  ExportJobStatusBadge,
} from "./export-job-status-badge";

import {
  ExportHistoryDownloadButton,
} from "./export-history-download-button";

import {
  ExportRetryButton,
} from "./export-retry-button";

import {
  EXPORT_HISTORY_UPDATED_EVENT,
} from "../utils/secure-export-client";

interface Props {
  scopeKey: string;
  canCreate: boolean;
}

const dateFormatter = new Intl.DateTimeFormat(
  "en-NG",
  {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }
);

const numberFormatter = new Intl.NumberFormat(
  "en-NG"
);

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function getEffectiveStatus(
  status: ExportJobStatus,
  expiresAt: string | null,
  now: number
): ExportJobStatus {
  if (
    status === "COMPLETED" &&
    expiresAt !== null &&
    new Date(expiresAt).getTime() <= now
  ) {
    return "EXPIRED";
  }

  return status;
}

export function ExportJobHistory({
  scopeKey,
  canCreate,
}: Props) {
  const [page, setPage] = useState(1);

  const [status, setStatus] = useState<
    ExportJobStatus | "ALL"
  >("ALL");

  const [cancellingJobId, setCancellingJobId] =
    useState<string | null>(null);

  const queryClient = useQueryClient();

  const query = useExportJobs(scopeKey, {
    page,

    status:
      status === "ALL"
        ? undefined
        : status,
  });

  const cancelMutation =
    useCancelExportJob(scopeKey);

  useEffect(() => {
    function refreshHistory() {
      void queryClient.invalidateQueries({
        queryKey:
          exportJobKeys.admin(scopeKey),
      });
    }

    window.addEventListener(
      EXPORT_HISTORY_UPDATED_EVENT,
      refreshHistory
    );

    return () => {
      window.removeEventListener(
        EXPORT_HISTORY_UPDATED_EVENT,
        refreshHistory
      );
    };
  }, [queryClient, scopeKey]);

  async function handleCancel(
    jobId: string
  ) {
    if (
      !canCreate ||
      cancellingJobId !== null
    ) {
      return;
    }

    if (
      !window.confirm(
        "Cancel this pending export job?"
      )
    ) {
      return;
    }

    setCancellingJobId(jobId);

    try {
      await cancelMutation.mutateAsync(jobId);

      toast.success(
        "Export job cancelled."
      );

      window.dispatchEvent(
        new Event(
          EXPORT_HISTORY_UPDATED_EVENT
        )
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Cancellation failed."
      );
    } finally {
      setCancellingJobId(null);
    }
  }

  // Use the latest successful query timestamp
  // to evaluate report expiry consistently.
  const now = query.dataUpdatedAt;

  const totalPages = Math.max(
    1,
    query.data?.totalPages ?? 1
  );

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Export History
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            View and manage your report generation jobs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* STATUS FILTER */}

          <select
            aria-label="Filter export status"
            value={status}
            onChange={(event) => {
              setStatus(
                event.target.value as
                  ExportJobStatus | "ALL"
              );

              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="ALL">
              All statuses
            </option>

            {EXPORT_JOB_STATUSES.map(
              (value) => (
                <option
                  key={value}
                  value={value}
                >
                  {EXPORT_STATUS_LABELS[value]}
                </option>
              )
            )}
          </select>

          {/* REFRESH BUTTON */}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() =>
              void query.refetch()
            }
          >
            <RefreshCw
              className={`mr-2 size-4 ${
                query.isFetching
                  ? "animate-spin"
                  : ""
              }`}
            />

            Refresh
          </Button>
        </div>
      </div>

      {/* LOADING STATE */}

      {query.isPending ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin" />

          Loading export history...
        </div>
      ) : query.isError ? (
        /* ERROR STATE */

        <div
          role="alert"
          className="space-y-3 py-10 text-center"
        >
          <p className="text-sm text-destructive">
            Export history could not be loaded.
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={() =>
              void query.refetch()
            }
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          {/* EMPTY STATE */}

          {query.data.data.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-16">
              <div className="rounded-full bg-muted p-4">
                <FileDown className="size-7 text-muted-foreground" />
              </div>

              <h3 className="font-medium">
                No export jobs found
              </h3>

              <p className="max-w-sm text-center text-sm text-muted-foreground">
                {status === "ALL"
                  ? "Generated report jobs will appear here."
                  : "No export jobs match the selected status."}
              </p>

              {status !== "ALL" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatus("ALL");
                    setPage(1);
                  }}
                >
                  Clear filter
                </Button>
              )}
            </div>
          ) : (
            /* EXPORT HISTORY TABLE */

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-muted/40">
                  <tr className="border-b text-muted-foreground">
                    <th
                      scope="col"
                      className="p-3 font-medium"
                    >
                      Report
                    </th>

                    <th
                      scope="col"
                      className="p-3 font-medium"
                    >
                      Format
                    </th>

                    <th
                      scope="col"
                      className="p-3 font-medium"
                    >
                      Records
                    </th>

                    <th
                      scope="col"
                      className="p-3 font-medium"
                    >
                      Status
                    </th>

                    <th
                      scope="col"
                      className="p-3 font-medium"
                    >
                      Created
                    </th>

                    <th
                      scope="col"
                      className="p-3 text-right font-medium"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {query.data.data.map((job) => {
                    const effectiveStatus =
                      getEffectiveStatus(
                        job.status,
                        job.expires_at,
                        now
                      );

                    const canDownload =
                      effectiveStatus === "COMPLETED" &&
                      job.expires_at !== null &&
                      new Date(
                        job.expires_at
                      ).getTime() > now;

                    const canRegenerate =
                      canCreate &&
                      (
                        effectiveStatus === "FAILED" ||
                        effectiveStatus === "EXPIRED" ||
                        effectiveStatus === "CANCELLED"
                      );

                    const canCancel =
                      canCreate &&
                      effectiveStatus === "PENDING";

                    const isCancelling =
                      cancellingJobId === job.id;

                    return (
                      <tr
                        key={job.id}
                        className="border-b transition-colors last:border-b-0 hover:bg-muted/30"
                      >
                        {/* REPORT TYPE */}

                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="shrink-0 rounded-lg bg-muted p-2">
                              <FileDown className="size-4 text-muted-foreground" />
                            </div>

                            <div className="min-w-0">
                              <p className="font-medium">
                                {
                                  EXPORT_REPORT_LABELS[
                                    job.report_type
                                  ]
                                }
                              </p>

                              {job.file_name && (
                                <p
                                  title={job.file_name}
                                  className="mt-1 max-w-56 truncate text-xs text-muted-foreground"
                                >
                                  {job.file_name}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* FILE FORMAT */}

                        <td className="p-3">
                          <span className="rounded-md border bg-muted/40 px-2 py-1 text-xs font-medium">
                            {
                              EXPORT_FORMAT_LABELS[
                                job.file_format
                              ]
                            }
                          </span>
                        </td>

                        {/* TOTAL RECORDS */}

                        <td className="p-3 tabular-nums">
                          {numberFormatter.format(
                            job.total_records
                          )}
                        </td>

                        {/* EFFECTIVE STATUS */}

                        <td className="p-3">
                          <ExportJobStatusBadge
                            status={effectiveStatus}
                          />
                        </td>

                        {/* CREATED DATE */}

                        <td className="p-3 text-muted-foreground">
                          {formatDate(
                            job.created_at
                          )}
                        </td>

                        {/* JOB ACTIONS */}

                        <td className="p-3">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {/* SECURE DOWNLOAD */}

                            {canDownload &&
                              job.expires_at !== null && (
                                <ExportHistoryDownloadButton
                                  jobId={job.id}
                                  expiresAt={job.expires_at}
                                />
                              )}

                            {/* REGENERATE REPORT */}

                            {canRegenerate && (
                              <ExportRetryButton
                                jobId={job.id}
                                reportType={job.report_type}
                                fileFormat={job.file_format}
                              />
                            )}

                            {/* CANCEL PENDING JOB */}

                            {canCancel && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={
                                  cancellingJobId !== null ||
                                  cancelMutation.isPending
                                }
                                onClick={() =>
                                  void handleCancel(
                                    job.id
                                  )
                                }
                                className="text-destructive hover:text-destructive"
                              >
                                {isCancelling ? (
                                  <Loader2 className="mr-2 size-4 animate-spin" />
                                ) : (
                                  <XCircle className="mr-2 size-4" />
                                )}

                                {isCancelling
                                  ? "Cancelling..."
                                  : "Cancel"}
                              </Button>
                            )}

                            {/* PROCESSING INDICATOR */}

                            {effectiveStatus === "PROCESSING" && (
                              <span
                                role="status"
                                className="flex items-center gap-2 text-xs text-muted-foreground"
                              >
                                <Loader2 className="size-3.5 animate-spin" />

                                Generating report...
                              </span>
                            )}

                            {/* PENDING INDICATOR */}

                            {effectiveStatus === "PENDING" &&
                              !canCancel && (
                                <span className="text-xs text-muted-foreground">
                                  Awaiting generation
                                </span>
                              )}

                            {/* UNAVAILABLE ACTIONS */}

                            {!canDownload &&
                              !canRegenerate &&
                              !canCancel &&
                              effectiveStatus !== "PROCESSING" &&
                              effectiveStatus !== "PENDING" && (
                                <span className="text-xs text-muted-foreground">
                                  No actions available
                                </span>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">
              {numberFormatter.format(
                query.data.total
              )}{" "}
              {query.data.total === 1
                ? "export job"
                : "export jobs"}

              {" · "}

              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              {page > totalPages && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPage(totalPages)
                  }
                >
                  Last available page
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  page <= 1 ||
                  query.isFetching
                }
                onClick={() =>
                  setPage((previous) =>
                    Math.max(
                      1,
                      previous - 1
                    )
                  )
                }
              >
                <ChevronLeft className="mr-1 size-4" />

                Previous
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  page >= totalPages ||
                  query.isFetching
                }
                onClick={() =>
                  setPage((previous) =>
                    previous + 1
                  )
                }
              >
                Next

                <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}