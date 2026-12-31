"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardComplianceAction,
} from "../actions/dashboard-compliance.actions";

import type {
  DashboardComplianceFilters,
} from "../types/dashboard-compliance.types";

import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

export const DASHBOARD_COMPLIANCE_QUERY_KEY =
  "dashboard-compliance";

export function useDashboardCompliance(
  administratorId: string,

  filters: DashboardComplianceFilters,

  enabled = true
) {
  return useQuery({
    queryKey: [
      DASHBOARD_COMPLIANCE_QUERY_KEY,

      administratorId,

      filters.editionId,

      filters.stateId,
    ],

    queryFn: async () => {
      const result =
        await getDashboardComplianceAction(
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
      administratorId.length > 0 &&
      filters.editionId.length > 0,

    ...DASHBOARD_SHARED_QUERY_OPTIONS,
    ...DASHBOARD_REFRESH_POLICY.COMPLIANCE,
  });
}