"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardFilterOptionsAction,
} from "../actions/dashboard-filter-options.actions";

export const DASHBOARD_FILTER_OPTIONS_QUERY_KEY =
  "dashboard-filter-options";

export function useDashboardFilterOptions(
  administratorId: string,
  authorizationScope: string
) {
  return useQuery({
    queryKey: [
      DASHBOARD_FILTER_OPTIONS_QUERY_KEY,
      administratorId,
      authorizationScope,
    ],

    queryFn: async () => {
      const result =
        await getDashboardFilterOptionsAction();

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    enabled:
      administratorId.length > 0,

    staleTime: 0,

    gcTime: 0,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    refetchInterval: 60_000,

    refetchIntervalInBackground: false,

    retry: false,
  });
}