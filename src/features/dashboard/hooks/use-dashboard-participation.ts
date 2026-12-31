"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getDashboardParticipationAction,
} from "../actions/dashboard-participation.actions";

import type {
  DashboardParticipationFilters,
} from "../types/dashboard-participation.types";

import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

export const DASHBOARD_PARTICIPATION_QUERY_KEY =
  "dashboard-participation";

export function useDashboardParticipation(
  administratorId: string,

  filters: DashboardParticipationFilters
) {
  return useQuery({
    queryKey: [
      DASHBOARD_PARTICIPATION_QUERY_KEY,

      administratorId,

      filters.editionId,

      filters.stateId,
    ],

    queryFn: async () => {
      const result =
        await getDashboardParticipationAction(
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
    ...DASHBOARD_REFRESH_POLICY.PARTICIPATION,
  });
}