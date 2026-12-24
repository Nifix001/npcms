
"use client";

import { useState } from "react";

import {
  FileSpreadsheet,
  History,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { useAdmin } from "@/providers/admin-provider";

import {
  useImportJobs,
  useImportJobProgress,
  useCancelImportJob,
} from "../hooks/use-import-jobs";

import {
  calculateImportProgress,
  calculatePercentage,
  isCancellableJob,
} from "../utils/job-progress";

import type {
  BulkJobFilters,
  ImportJob,
} from "../types/bulk-management.types";

import { importValidationSummarySchema } from "@/features/imports/schemas/import-validation-persistence.schema";
import { JobStatusBadge } from "./job-status-badge";
import { JobProgressBar } from "./job-progress-bar";

import {
  JobHistoryFilters,
  type JobFilterOption,
} from "./job-history-filters";

import {
  JobHistoryPagination,
} from "./job-history-pagination";

import {
  JobHistorySkeleton,
} from "./job-history-skeleton";

import {
  JobHistoryEmptyState,
} from "./job-history-empty-state";

import {
  JobHistoryErrorState,
} from "./job-history-error-state";

import { CancelJobDialog } from "./cancel-job-dialog";

import {
  ImportJobRowDetails,
} from "./import-job-row-details";

interface ImportJobHistoryProps {
  states?: JobFilterOption[];
  editions?: JobFilterOption[];
}

function ImportProgressDetails({
  adminId,
  jobId,
}: {
  adminId: string;
  jobId: string;
}) {
  const query = useImportJobProgress(adminId, jobId);

  if (query.isPending) {
    return (
      <span className="text-xs text-muted-foreground">
        Loading progress...
      </span>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => void query.refetch()}
      >
        Retry progress
      </Button>
    );
  }

  const progress = query.data;
  const counts = progress.counts;

  const isValidationStage =
    progress.status === "VALIDATING" ||
    progress.status === "READY" ||
    ((progress.status === "FAILED" || progress.status === "CANCELLED") && !progress.startedAt);
  const validated = counts.validRows + counts.invalidRows + counts.duplicateRows;

  if (isValidationStage) {
    return (
      <JobProgressBar
        percentage={calculatePercentage(validated, progress.totalRows)}
        processed={validated}
        total={progress.totalRows}
        label="Validation progress"
      />
    );
  }

  const processed =
    counts.importedRows +
    counts.failedRows +
    counts.skippedRows +
    counts.invalidRows +
    counts.duplicateRows;

  return (
    <JobProgressBar
      percentage={calculateImportProgress(progress)}
      processed={processed}
      total={progress.totalRows}
      successful={counts.importedRows}
      label="Registration progress"
    />
  );
}

function ImportValidationHistorySummary({ job }: { job: ImportJob }) {
  const result = importValidationSummarySchema.safeParse(job.validation_summary);
  if (!result.success) return null;
  return (
    <p className="mt-1 text-xs text-muted-foreground">
      {result.data.readyParticipants} eligible · {result.data.participantsRequiringReview} review
    </p>
  );
}

export function ImportJobHistory({
  states = [],
  editions = [],
}: ImportJobHistoryProps) {
  const { admin, isNationalAdmin } = useAdmin();

  const [filters, setFilters] = useState<BulkJobFilters>({
    page: 1,
    pageSize: 20,
  });

  const [expandedJobId, setExpandedJobId] =
    useState<string | null>(null);

  const [selectedJob, setSelectedJob] =
    useState<ImportJob | null>(null);

  const [selectedImportJobId, setSelectedImportJobId] =
    useState<string | null>(null);

  const query = useImportJobs(admin.id, filters);
  const cancelMutation = useCancelImportJob(admin.id);

  const jobs = query.data?.data ?? [];

  function confirmCancellation() {
    if (!selectedJob) return;

    cancelMutation.mutate(selectedJob.id, {
      onSuccess: () => setSelectedJob(null),
    });
  }

  function stateLabel(id: string) {
    return states.find((state) => state.id === id)?.label
      ?? (
        admin.stateUuid === id
          ? admin.stateName
          : null
      )
      ?? id;
  }

  function editionLabel(id: string) {
    return editions.find((edition) => edition.id === id)
      ?.label ?? id;
  }

  return (
    <Card className="shadow-none">
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <History className="size-5 text-primary" />

            <div>
              <h2 className="text-lg font-semibold">
                Import Job History
              </h2>

              <p className="text-sm text-muted-foreground">
                Monitor database-backed participant import jobs.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw
              className={`mr-2 size-4 ${query.isFetching ? "animate-spin" : ""
                }`}
            />
            Refresh
          </Button>
        </div>

        <JobHistoryFilters
          filters={filters}
          onChange={(value) => {
            setExpandedJobId(null);
            setFilters(value);
          }}
          states={states}
          editions={editions}
          showStateFilter={isNationalAdmin}
        />

        {query.isPending ? (
          <JobHistorySkeleton />
        ) : query.isError ? (
          <JobHistoryErrorState
            message={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : jobs.length === 0 ? (
          <JobHistoryEmptyState
            title="No import jobs found"
            description="No database-backed import jobs match your current filters."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Filename</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Edition</TableHead>
                  <TableHead>Total rows</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>
                      <div className="flex min-w-48 items-center gap-2">
                        <FileSpreadsheet className="size-4 shrink-0 text-emerald-600" />

                        <span className="max-w-64 break-all font-medium">
                          {job.file_name}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      {stateLabel(job.state_id)}
                    </TableCell>

                    <TableCell>
                      {editionLabel(job.edition_id)}
                    </TableCell>

                    <TableCell>
                      {job.total_rows.toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell>
                      <JobStatusBadge status={job.status} />
                      <ImportValidationHistorySummary job={job} />
                    </TableCell>

                    <TableCell>
                      {expandedJobId === job.id ? (
                        <div className="space-y-2">
                          <ImportProgressDetails
                            adminId={admin.id}
                            jobId={job.id}
                          />

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setExpandedJobId(null)}
                          >
                            Hide progress
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setExpandedJobId(job.id)}
                        >
                          View progress
                        </Button>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-xs">
                      {new Date(job.created_at).toLocaleString(
                        "en-NG",
                        { timeZone: "Africa/Lagos" }
                      )}
                    </TableCell>

                    <TableCell>
                      {isCancellableJob(job.status) ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          disabled={cancelMutation.isPending}
                          onClick={() => setSelectedJob(job)}
                        >
                          <XCircle className="mr-1 size-4" />
                          Cancel
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          No actions
                        </span>
                      )}
                    </TableCell>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSelectedImportJobId(
                          (previous) =>
                            previous === job.id
                              ? null
                              : job.id
                        )
                      }
                    >
                      {selectedImportJobId === job.id
                        ? "Hide rows"
                        : "View rows"}
                    </Button>
                  </TableRow>

                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {query.data && !query.isError && (
          <JobHistoryPagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            totalPages={query.data.totalPages}
            disabled={query.isFetching}
            onPageChange={(page) => {
              setExpandedJobId(null);
              setFilters((previous) => ({
                ...previous,
                page,
              }));
            }}
          />
        )}

        {selectedImportJobId && (
          <ImportJobRowDetails
            key={`${admin.id}:${selectedImportJobId}`}
            adminId={admin.id}
            jobId={selectedImportJobId}
          />
        )}

        <CancelJobDialog
          open={Boolean(selectedJob)}
          jobName={selectedJob?.file_name ?? "this import job"}
          pending={cancelMutation.isPending}
          onOpenChange={(open) => {
            if (!open) setSelectedJob(null);
          }}
          onConfirm={confirmCancellation}
        />
      </CardContent>
    </Card>
  );
}
