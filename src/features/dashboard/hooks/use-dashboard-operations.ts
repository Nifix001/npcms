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

import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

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

    ...DASHBOARD_SHARED_QUERY_OPTIONS,
    ...DASHBOARD_REFRESH_POLICY.OPERATIONS,
  });
}