"use client";

import { useState } from "react";

import {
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
  usePhotoUploadJobs,
  usePhotoUploadJobProgress,
  useCancelPhotoUploadJob,
} from "../hooks/use-photo-upload-jobs";

import {
  PHOTO_UPLOAD_METHOD_LABELS,
} from "../constants/bulk-management.constants";

import {
  calculatePhotoUploadProgress,
  isCancellableJob,
} from "../utils/job-progress";

import type {
  BulkJobFilters,
  PhotoUploadJob,
} from "../types/bulk-management.types";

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
  PhotoJobRecovery,
} from "./photo-job-recovery";

interface PhotoUploadJobHistoryProps {
  states?: JobFilterOption[];
  editions?: JobFilterOption[];
}

function PhotoProgressDetails({
  adminId,
  jobId,
}: {
  adminId: string;
  jobId: string;
}) {
  const query = usePhotoUploadJobProgress(adminId, jobId);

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

  const processed =
    counts.uploadedFiles +
    counts.failedFiles +
    counts.invalidFiles +
    counts.skippedFiles;

  return (
    <JobProgressBar
      percentage={calculatePhotoUploadProgress(progress)}
      processed={processed}
      total={progress.totalFiles}
      successful={counts.uploadedFiles}
      label="Upload progress"
    />
  );
}

export function PhotoUploadJobHistory({
  states = [],
  editions = [],
}: PhotoUploadJobHistoryProps) {
  const { admin, isNationalAdmin } = useAdmin();

  const [recoveryJobId, setRecoveryJobId] =
    useState<string | null>(null);

  const [filters, setFilters] = useState<BulkJobFilters>({
    page: 1,
    pageSize: 20,
  });

  const [expandedJobId, setExpandedJobId] =
    useState<string | null>(null);

  const [selectedJob, setSelectedJob] =
    useState<PhotoUploadJob | null>(null);

  const query = usePhotoUploadJobs(admin.id, filters);

  const cancelMutation =
    useCancelPhotoUploadJob(admin.id);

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
                Bulk Photo Upload Jobs
              </h2>

              <p className="text-sm text-muted-foreground">
                Monitor secure database-backed photograph upload batches.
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
            title="No bulk photo jobs found"
            description="No database-backed photograph upload jobs match your current filters."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Batch reference</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Edition</TableHead>
                  <TableHead>Total files</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="font-mono text-xs">
                      {job.id.slice(0, 8).toUpperCase()}
                    </TableCell>

                    <TableCell>
                      {PHOTO_UPLOAD_METHOD_LABELS[job.upload_method]}
                    </TableCell>

                    <TableCell>
                      {stateLabel(job.state_id)}
                    </TableCell>

                    <TableCell>
                      {editionLabel(job.edition_id)}
                    </TableCell>

                    <TableCell>
                      {job.total_files.toLocaleString("en-NG")}
                    </TableCell>

                    <TableCell>
                      <JobStatusBadge status={job.status} />
                    </TableCell>

                    <TableCell>
                      {expandedJobId === job.id ? (
                        <div className="space-y-2">
                          <PhotoProgressDetails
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setRecoveryJobId((previous) =>
                            previous === job.id
                              ? null
                              : job.id
                          )
                        }
                      >
                        {recoveryJobId === job.id
                          ? "Hide details"
                          : "View details"}
                      </Button>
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {recoveryJobId && (
          <PhotoJobRecovery
            key={`${admin.id}:${recoveryJobId}`}
            adminId={admin.id}
            jobId={recoveryJobId}
            onRetryJobCreated={(newJobId) => {
              setRecoveryJobId(newJobId);
            }}
          />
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
              setRecoveryJobId(null);
              setFilters((previous) => ({
                ...previous,
                page,
              }));
            }}
          />
        )}

        <CancelJobDialog
          open={Boolean(selectedJob)}
          jobName={
            selectedJob
              ? `photo batch ${selectedJob.id.slice(0, 8).toUpperCase()}`
              : "this photograph upload job"
          }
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
