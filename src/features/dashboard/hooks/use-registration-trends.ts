"use client";

import {
  useQuery,
} from "@tanstack/react-query";

import {
  getRegistrationTrendsAction,
} from "../actions/registration-trends.actions";

import type {
  RegistrationTrendFilters,
} from "../types/registration-trends.types";

export const REGISTRATION_TRENDS_QUERY_KEY =
  "dashboard-registration-trends";

export function useRegistrationTrends(
  administratorId: string,

  filters: RegistrationTrendFilters,

  enabled = true
) {
  return useQuery({
    queryKey: [
      REGISTRATION_TRENDS_QUERY_KEY,

      administratorId,

      filters.editionId,

      filters.stateId,

      filters.days,

      filters.granularity,
    ],

    queryFn: async () => {
      const result =
        await getRegistrationTrendsAction(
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