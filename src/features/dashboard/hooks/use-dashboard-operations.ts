"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardOperationsAction,
} from "../actions/dashboard-operations.actions";

import type {
  DashboardOperationsFilters,
} from "../types/dashboard-operations.types";

export const DASHBOARD_OPERATIONS_QUERY_KEY =
  "dashboard-operations";

export function useDashboardOperations(
  administratorId: string,

  filters: DashboardOperationsFilters
) {
  return useQuery({
    queryKey: [
      DASHBOARD_OPERATIONS_QUERY_KEY,

      administratorId,

      filters.editionId,

      filters.stateId,
    ],

    queryFn: async () => {
      const result =
        await getDashboardOperationsAction(
          filters
        );

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    enabled:
      administratorId.length > 0 &&

      filters.editionId.length > 0,

    staleTime: 30_000,

    gcTime: 0,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    refetchInterval: 60_000,

    refetchIntervalInBackground: false,

    retry: false,
  });
}