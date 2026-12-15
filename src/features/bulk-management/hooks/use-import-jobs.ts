"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import {
  createImportJobAction,
  listImportJobsAction,
  getImportJobAction,
  getImportJobProgressAction,
  cancelImportJobAction,
} from "../actions/import-job.actions";

import {
  BULK_MANAGEMENT_LIMITS,
} from "../constants/bulk-management.constants";

import {
  isActiveJob,
} from "../utils/job-progress";

import type {
  BulkJobFilters,
  CreateImportJobInput,
  BulkActionResult,
} from "../types/bulk-management.types";

function unwrap<T>(
  result: BulkActionResult<T>
): T {
  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

export const importJobKeys = {
  all: (adminId: string) =>
    ["bulk-import-jobs", adminId] as const,

  list: (
    adminId: string,
    filters: BulkJobFilters
  ) =>
    [
      ...importJobKeys.all(adminId),
      "list",
      filters,
    ] as const,

  detail: (
    adminId: string,
    jobId: string
  ) =>
    [
      ...importJobKeys.all(adminId),
      "detail",
      jobId,
    ] as const,

  progress: (
    adminId: string,
    jobId: string
  ) =>
    [
      ...importJobKeys.all(adminId),
      "progress",
      jobId,
    ] as const,
};

export function useImportJobs(
  adminId: string,
  filters: BulkJobFilters = {}
) {
  return useQuery({
    queryKey: importJobKeys.list(
      adminId,
      filters
    ),

    queryFn: async () =>
      unwrap(await listImportJobsAction(filters)),

    enabled: Boolean(adminId),

    staleTime: 10000,

    retry: false,

    refetchInterval: (query) => {
      const jobs = query.state.data?.data;

      return jobs?.some(
        (job) => isActiveJob(job.status)
      )
        ? BULK_MANAGEMENT_LIMITS.JOB_POLL_INTERVAL
        : false;
    },
  });
}

export function useImportJob(
  adminId: string,
  jobId: string
) {
  return useQuery({
    queryKey: importJobKeys.detail(
      adminId,
      jobId
    ),

    queryFn: async () =>
      unwrap(await getImportJobAction(jobId)),

    enabled: Boolean(adminId && jobId),

    retry: false,
  });
}

export function useImportJobProgress(
  adminId: string,
  jobId: string
) {
  return useQuery({
    queryKey: importJobKeys.progress(
      adminId,
      jobId
    ),

    queryFn: async () =>
      unwrap(
        await getImportJobProgressAction(jobId)
      ),

    enabled: Boolean(adminId && jobId),

    retry: false,

    refetchInterval: (query) => {
      const progress = query.state.data;

      return progress &&
        isActiveJob(progress.status)
        ? BULK_MANAGEMENT_LIMITS.JOB_POLL_INTERVAL
        : false;
    },
  });
}

export function useCreateImportJob(
  adminId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CreateImportJobInput
    ) =>
      unwrap(await createImportJobAction(input)),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: importJobKeys.all(adminId),
      });

      toast.success(
        "Import job created successfully."
      );
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useCancelImportJob(
  adminId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobId: string) =>
      unwrap(await cancelImportJobAction(jobId)),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: importJobKeys.all(adminId),
      });

      toast.success("Import job cancelled.");
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
