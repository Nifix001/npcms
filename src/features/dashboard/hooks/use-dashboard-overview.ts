"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getDashboardOverviewAction,
} from "../actions/dashboard.actions";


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