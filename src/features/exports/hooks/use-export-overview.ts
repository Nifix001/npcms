"use client";

import {
  useEffect,
} from "react";

import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getExportOverviewAction,
} from "../actions/export-overview.actions";

import {
  EXPORT_HISTORY_UPDATED_EVENT,
} from "../utils/secure-export-client";

export const exportOverviewKeys = {
  all: ["export-overview"] as const,

  admin: (scopeKey: string) =>
    [
      "export-overview",
      scopeKey,
    ] as const,
};

export function useExportOverview(
  scopeKey: string
) {
  const queryClient = useQueryClient();

  useEffect(() => {
    function refreshOverview() {
      void queryClient.invalidateQueries({
        queryKey:
          exportOverviewKeys.admin(scopeKey),
      });
    }

    window.addEventListener(
      EXPORT_HISTORY_UPDATED_EVENT,
      refreshOverview
    );

    return () => {
      window.removeEventListener(
        EXPORT_HISTORY_UPDATED_EVENT,
        refreshOverview
      );
    };
  }, [queryClient, scopeKey]);

  return useQuery({
    queryKey:
      exportOverviewKeys.admin(scopeKey),

    queryFn: async () => {
      const result =
        await getExportOverviewAction();

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    staleTime: 0,

    refetchOnWindowFocus: true,

    refetchInterval: (query) => {
      const statistics =
        query.state.data?.statistics;

      if (
        statistics &&
        (
          statistics.pending > 0 ||
          statistics.processing > 0
        )
      ) {
        return 5000;
      }

      return 60000;
    },

    retry: 1,
  });
}