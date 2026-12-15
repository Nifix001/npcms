
"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import {
  createPhotoUploadJobAction,
  listPhotoUploadJobsAction,
  getPhotoUploadJobAction,
  getPhotoUploadJobProgressAction,
  cancelPhotoUploadJobAction,
} from "../actions/photo-upload-job.actions";

import {
  BULK_MANAGEMENT_LIMITS,
} from "../constants/bulk-management.constants";

import {
  isActiveJob,
} from "../utils/job-progress";

import type {
  BulkJobFilters,
  CreatePhotoUploadJobInput,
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

export const photoUploadJobKeys = {
  all: (adminId: string) =>
    ["bulk-photo-upload-jobs", adminId] as const,

  list: (
    adminId: string,
    filters: BulkJobFilters
  ) =>
    [
      ...photoUploadJobKeys.all(adminId),
      "list",
      filters,
    ] as const,

  detail: (
    adminId: string,
    jobId: string
  ) =>
    [
      ...photoUploadJobKeys.all(adminId),
      "detail",
      jobId,
    ] as const,

  progress: (
    adminId: string,
    jobId: string
  ) =>
    [
      ...photoUploadJobKeys.all(adminId),
      "progress",
      jobId,
    ] as const,
};

export function usePhotoUploadJobs(
  adminId: string,
  filters: BulkJobFilters = {}
) {
  return useQuery({
    queryKey: photoUploadJobKeys.list(
      adminId,
      filters
    ),

    queryFn: async () =>
      unwrap(
        await listPhotoUploadJobsAction(filters)
      ),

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

export function usePhotoUploadJob(
  adminId: string,
  jobId: string
) {
  return useQuery({
    queryKey: photoUploadJobKeys.detail(
      adminId,
      jobId
    ),

    queryFn: async () =>
      unwrap(
        await getPhotoUploadJobAction(jobId)
      ),

    enabled: Boolean(adminId && jobId),

    retry: false,
  });
}

export function usePhotoUploadJobProgress(
  adminId: string,
  jobId: string
) {
  return useQuery({
    queryKey: photoUploadJobKeys.progress(
      adminId,
      jobId
    ),

    queryFn: async () =>
      unwrap(
        await getPhotoUploadJobProgressAction(jobId)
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

export function useCreatePhotoUploadJob(
  adminId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CreatePhotoUploadJobInput
    ) =>
      unwrap(
        await createPhotoUploadJobAction(input)
      ),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: photoUploadJobKeys.all(adminId),
      });

      toast.success(
        "Photograph upload job created."
      );
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useCancelPhotoUploadJob(
  adminId: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (jobId: string) =>
      unwrap(
        await cancelPhotoUploadJobAction(jobId)
      ),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: photoUploadJobKeys.all(adminId),
      });

      toast.success(
        "Photograph upload job cancelled."
      );
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
