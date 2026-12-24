"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createExportJobAction,
  listExportJobsAction,
  cancelExportJobAction,
} from "../actions/export-job.actions";

import {
  EXPORT_LIMITS,
} from "../constants/export.constants";

import type {
  CreateExportJobInput,
  ExportJobFilters,
} from "../types/export-job.types";


export const exportJobKeys = {
  all: ["export-jobs"] as const,

  admin: (scopeKey: string) =>
    [
      "export-jobs",
      scopeKey,
    ] as const,

  list: (
    scopeKey: string,
    filters: ExportJobFilters
  ) =>
    [
      "export-jobs",
      scopeKey,
      "list",
      filters,
    ] as const,
};


export function useExportJobs(
  scopeKey: string,
  filters: ExportJobFilters = {}
) {
  return useQuery({
    queryKey: exportJobKeys.list(
      scopeKey,
      filters
    ),

    queryFn: async () => {
      const result =
        await listExportJobsAction(
          filters
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,

    refetchInterval: (query) => {
      const jobs =
        query.state.data?.data ?? [];

      const hasActiveJobs =
        jobs.some(
          (job) =>
            job.status === "PENDING" ||
            job.status === "PROCESSING"
        );

      return hasActiveJobs
        ? 5000
        : false;
    },
  });
}


export function useCreateExportJob(
  scopeKey: string
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: async (
      input: CreateExportJobInput
    ) => {
      const result =
        await createExportJobAction(
          input
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey:
          exportJobKeys.admin(scopeKey),
      });
    },
  });
}


export function useCancelExportJob(
  scopeKey: string
) {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: async (
      jobId: string
    ) => {
      const result =
        await cancelExportJobAction({
          jobId,
        });

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey:
          exportJobKeys.admin(scopeKey),
      });
    },
  });
}