"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getDashboardOverviewAction,
} from "../actions/dashboard.actions";

import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

export function useDashboardOverview(
  editionId: string,
  stateId: string | null
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "dashboard-overview",
      admin.id,
      editionId,
      stateId,
    ],

    queryFn: () =>
      getDashboardOverviewAction(
        editionId,
        stateId
      ),

    enabled:
      Boolean(editionId) &&
      stateId !== "",

    staleTime: 30_000,

    refetchOnWindowFocus: true,
  });
}