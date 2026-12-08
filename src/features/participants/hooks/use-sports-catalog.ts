"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getSportsCatalogAction,
} from "../actions/participant.actions";

export function useSportsCatalog(editionId: string) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "sports-catalog",
      admin.id,
      editionId,
    ],

    queryFn: () =>
      getSportsCatalogAction(editionId),

    enabled: Boolean(editionId),

    staleTime: 60_000,
  });
}