"use client";

import {
  useState,
  useEffect,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  useExportJobs,
  useCancelExportJob,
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
  useQueryClient,
} from "@tanstack/react-query";

import {
  exportJobKeys,
} from "../hooks/use-export-jobs";

import {
  ExportHistoryDownloadButton,
} from "./export-history-download-button";

import {
  EXPORT_HISTORY_UPDATED_EVENT,
} from "../utils/secure-export-client";


interface Props {
  scopeKey: string;
  canCreate: boolean;
}


function formatDate(
  value: string
) {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Lagos",
    }
  ).format(new Date(value));
}


export function ExportJobHistory({
  scopeKey,
  canCreate,
}: Props) {
  const [page, setPage] =
    useState(1);

  const [status, setStatus] =
    useState<ExportJobStatus | "ALL">(
      "ALL"
    );

  const queryClient = useQueryClient();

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
  }, [
    queryClient,
    scopeKey,
  ]);

  const query = useExportJobs(
    scopeKey,
    {
      page,

      status:
        status === "ALL"
          ? undefined
          : status,
    }
  );

  const cancelMutation =
    useCancelExportJob(scopeKey);


  async function handleCancel(
    jobId: string
  ) {
    if (
      !window.confirm(
        "Cancel this pending export job?"
      )
    ) {
      return;
    }

    try {
      await cancelMutation.mutateAsync(
        jobId
      );

      toast.success(
        "Export job cancelled."
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Cancellation failed."
      );
    }
  }


  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Export History
          </h2>

          <p className="text-sm text-muted-foreground">
            View and manage your report generation jobs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <Button
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() =>
              void query.refetch()
            }
          >
            <RefreshCw
              className={[
                "mr-2 size-4",
                query.isFetching
                  ? "animate-spin"
                  : "",
              ].join(" ")}
            />

            Refresh
          </Button>
        </div>
      </div>

      {query.isPending ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />

          Loading export history...
        </div>
      ) : query.isError ? (
        <div className="space-y-3 py-10 text-center">
          <p className="text-sm text-destructive">
            Export history could not be loaded.
          </p>

          <Button
            variant="outline"
            onClick={() =>
              void query.refetch()
            }
          >
            Try again
          </Button>
        </div>
      ) : query.data.data.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16">
          <div className="rounded-full bg-muted p-4">
            <FileDown className="size-7 text-muted-foreground" />
          </div>

          <h3 className="font-medium">
            No export jobs found
          </h3>

          <p className="max-w-sm text-center text-sm text-muted-foreground">
            Generated report jobs will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="p-3 font-medium">
                    Report
                  </th>

                  <th className="p-3 font-medium">
                    Format
                  </th>

                  <th className="p-3 font-medium">
                    Records
                  </th>

                  <th className="p-3 font-medium">
                    Status
                  </th>

                  <th className="p-3 font-medium">
                    Created
                  </th>

                  <th className="p-3 font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {query.data.data.map(
                  (job) => (
                    <tr
                      key={job.id}
                      className="border-b last:border-0"
                    >
                      <td className="min-w-44 p-3">
                        <p className="font-medium">
                          {
                            EXPORT_REPORT_LABELS[
                            job.report_type
                            ]
                          }
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {job.state_id
                            ? "State report"
                            : "National report"}
                        </p>
                      </td>

                      <td className="p-3">
                        {
                          EXPORT_FORMAT_LABELS[
                          job.file_format
                          ]
                        }
                      </td>

                      <td className="p-3">
                        {job.total_records.toLocaleString()}
                      </td>

                      <td className="p-3">
                        <ExportJobStatusBadge
                          status={job.status}
                        />
                      </td>

                      <td className="min-w-44 p-3 text-xs text-muted-foreground">
                        {formatDate(
                          job.created_at
                        )}
                      </td>

                      <td className="p-3">
                        {canCreate && job.status === "PENDING" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={cancelMutation.isPending}
                            onClick={() =>
                              void handleCancel(job.id)
                            }
                          >
                            Cancel
                          </Button>
                        ) : job.status === "COMPLETED" ? (
                          <ExportHistoryDownloadButton
                            jobId={job.id}
                            expiresAt={job.expires_at}
                          />
                        ) : job.status === "FAILED" ? (
                          <span className="text-xs text-muted-foreground">
                            Generate again
                          </span>
                        ) : job.status === "EXPIRED" ? (
                          <span className="text-xs text-muted-foreground">
                            File expired
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
              
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">
              {query.data.total} export jobs
              {" · "}
              Page {page} of{" "}
              {query.data.totalPages}
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={
                  page <= 1 ||
                  query.isFetching
                }
                onClick={() =>
                  setPage(
                    (previous) =>
                      Math.max(
                        1,
                        previous - 1
                      )
                  )
                }
              >
                <ChevronLeft className="size-4" />

                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >=
                  query.data.totalPages ||
                  query.isFetching
                }
                onClick={() =>
                  setPage(
                    (previous) =>
                      previous + 1
                  )
                }
              >
                Next

                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}