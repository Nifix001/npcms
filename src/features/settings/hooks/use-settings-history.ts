"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getSettingsChangeHistoryAction,
} from "../actions/settings-history.actions";

import type {
  SettingsHistoryFilters,
} from "../types/settings-history.types";

export function useSettingsHistory(
  administratorId: string,
  filters: SettingsHistoryFilters
) {
  return useQuery({
    queryKey: [
      "settings-change-history",

      administratorId,

      filters.category,

      filters.page,

      filters.pageSize,
    ],

    queryFn: async () => {
      const result =
        await getSettingsChangeHistoryAction(
          filters
        );

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    staleTime: 0,

    gcTime: 0,

    retry: false,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,
  });
}