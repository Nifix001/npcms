"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardAnalyticsAction,
} from "../actions/dashboard-analytics.actions";

import {
  DASHBOARD_ANALYTICS_QUERY_KEY,
  DASHBOARD_ANALYTICS_STALE_TIME,
  DASHBOARD_ANALYTICS_GC_TIME,
  DASHBOARD_ANALYTICS_REFRESH_INTERVAL,
} from "../constants/dashboard-analytics.constants";

import type {
  DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

export function useDashboardAnalytics(
  administratorId: string,
  filters: DashboardAnalyticsFilters,
  enabled = true
) {
  return useQuery({
    queryKey: [
      DASHBOARD_ANALYTICS_QUERY_KEY,
      administratorId,
      filters.editionId,
      filters.stateId,
    ],

    queryFn: async () => {
      const result =
        await getDashboardAnalyticsAction(
          filters
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    enabled:
      enabled &&
      administratorId.length > 0,

    staleTime:
      DASHBOARD_ANALYTICS_STALE_TIME,

    gcTime:
      DASHBOARD_ANALYTICS_GC_TIME,

    refetchInterval:
      DASHBOARD_ANALYTICS_REFRESH_INTERVAL,

    refetchIntervalInBackground:
      false,

    refetchOnMount:
      true,

    refetchOnWindowFocus:
      true,

    refetchOnReconnect:
      true,

    retry:
      false,
  });
}