"use client";

import {
  useState,
} from "react";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  getImportJobRowDetailsAction,
} from "../actions/bulk-recovery.actions";


interface Props {
  adminId: string;

  jobId: string;
}


function getStatusClass(
  status: string
) {
  switch (status) {
    case "IMPORTED":
    case "VALID":
      return "text-green-600 dark:text-green-400";

    case "FAILED":
    case "INVALID":
      return "text-destructive";

    case "DUPLICATE":
      return "text-amber-600 dark:text-amber-400";

    default:
      return "text-muted-foreground";
  }
}


function getIssueMessages(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 20)
    .map((issue) => {
      if (typeof issue === "string") {
        return issue.slice(0, 500);
      }

      if (
        issue &&
        typeof issue === "object" &&
        "message" in issue &&
        typeof issue.message === "string"
      ) {
        return issue.message.slice(0, 500);
      }

      return "Validation issue recorded.";
    });
}


export function ImportJobRowDetails({
  adminId,
  jobId,
}: Props) {
  const [page, setPage] =
    useState(1);

  const query = useQuery({
    queryKey: [
      "import-job-row-details",
      adminId,
      jobId,
      page,
    ],

    queryFn: async () => {
      const result =
        await getImportJobRowDetailsAction({
          jobId,

          page,

          pageSize: 20,
        });

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,

    refetchInterval: (query) => {
      const status =
        query.state.data?.job.status;

      return status === "VALIDATING" ||
        status === "PROCESSING"
          ? 5000
          : false;
    },
  });


  if (query.isPending) {
    return (
      <div className="flex items-center gap-2 rounded-xl border p-5 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />

        Loading import records...
      </div>
    );
  }


  if (query.isError || !query.data) {
    return (
      <div className="space-y-3 rounded-xl border p-5">
        <p className="text-sm text-destructive">
          Import records could not be loaded.
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void query.refetch()
          }
        >
          Retry
        </Button>
      </div>
    );
  }


  const {
    job,
    rows,
    total,
    totalPages,
  } = query.data;


  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">
            Import row details
          </h3>

          <p className="break-all text-sm text-muted-foreground">
            {job.file_name}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {job.status} · {total} recorded rows
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={query.isFetching}
          onClick={() =>
            void query.refetch()
          }
        >
          <RefreshCw className="mr-2 size-4" />

          Refresh
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground">
          No import rows have been recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="p-3">
                  Row
                </th>

                <th className="p-3">
                  Reference
                </th>

                <th className="p-3">
                  Status
                </th>

                <th className="p-3">
                  Passport filename
                </th>

                <th className="p-3">
                  Validation details
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => {
                const issues =
                  getIssueMessages(
                    row.validation_errors
                  );

                return (
                  <tr
                    key={row.id}
                    className="border-b align-top last:border-0"
                  >
                    <td className="p-3">
                      {row.row_number}
                    </td>

                    <td className="p-3">
                      {row.participant_reference ??
                        "—"}
                    </td>

                    <td className="p-3">
                      <span
                        className={[
                          "text-xs font-medium",

                          getStatusClass(
                            row.status
                          ),
                        ].join(" ")}
                      >
                        {row.status}
                      </span>
                    </td>

                    <td className="max-w-48 break-all p-3 text-xs">
                      {row.passport_filename ??
                        "—"}
                    </td>

                    <td className="min-w-48 p-3">
                      {row.requires_manual_review && (
                        <p className="mb-2 text-xs text-amber-600 dark:text-amber-400">
                          Manual review required
                        </p>
                      )}

                      {issues.length > 0 ? (
                        <details>
                          <summary className="cursor-pointer text-xs font-medium">
                            View issues
                            {" "}({issues.length})
                          </summary>

                          <ul className="mt-2 space-y-2">
                            {issues.map(
                              (issue, index) => (
                                <li
                                  key={index}
                                  className="text-xs text-muted-foreground"
                                >
                                  {issue}
                                </li>
                              )
                            )}
                          </ul>
                        </details>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No recorded issues
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          Page {page} of {totalPages}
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
              setPage((previous) =>
                Math.max(1, previous - 1)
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

            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}