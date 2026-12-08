"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getDashboardStatsAction,
} from "../actions/dashboard.actions";

export function useDashboardStats(
  editionId: string,
  stateId: string | null
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "dashboard",
      admin.id,
      editionId,
      stateId,
    ],

    queryFn: () =>
      getDashboardStatsAction(
        editionId,
        stateId
      ),

    enabled: Boolean(editionId) && stateId !== "",
  });
}