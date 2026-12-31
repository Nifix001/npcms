"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardFilterOptionsAction,
} from "../actions/dashboard-filter-options.actions";
import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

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

    ...DASHBOARD_SHARED_QUERY_OPTIONS,
    ...DASHBOARD_REFRESH_POLICY.FILTER_OPTIONS,
  });
}