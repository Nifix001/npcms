"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getIdCardDashboardAction,
  getIdCardDashboardOptionsAction,
} from "../actions/id-card-dashboard.actions";

import type {
  IdCardDashboardFilters,
} from "../types/id-card-dashboard.types";

export const idCardDashboardKeys = {
  all: [
    "id-cards",
    "dashboard",
  ] as const,

  list: (
    scopeKey: string,
    filters: IdCardDashboardFilters
  ) => [
    ...idCardDashboardKeys.all,
    scopeKey,
    "list",
    filters,
  ] as const,

  options: (
    scopeKey: string
  ) => [
    ...idCardDashboardKeys.all,
    scopeKey,
    "options",
  ] as const,
};

export function useIdCardDashboard(
  scopeKey: string,
  filters: IdCardDashboardFilters
) {
  return useQuery({
    queryKey:
      idCardDashboardKeys.list(
        scopeKey,
        filters
      ),

    queryFn: async () => {
      const result =
        await getIdCardDashboardAction(
          filters
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,

    gcTime: 60_000,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    retry: false,
  });
}

export function useIdCardDashboardOptions(
  scopeKey: string
) {
  return useQuery({
    queryKey:
      idCardDashboardKeys.options(
        scopeKey
      ),

    queryFn: async () => {
      const result =
        await getIdCardDashboardOptionsAction();

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,

    gcTime: 60_000,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    retry: false,
  });
}