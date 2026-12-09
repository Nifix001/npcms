
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getSportsEventsManagementAction,
  createSportAction,
  updateSportAction,
  createChampionshipEventAction,
  updateChampionshipEventAction,
} from "../actions/sports-events.actions";

import type {
  EventInput,
  EventUpdateInput,
  SportInput,
  SportUpdateInput,
} from "../schemas/sports-events.schema";

export function useSportsEventsManagement(
  editionId?: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "sports-events-management",
      admin.id,
      editionId ?? "all",
    ],

    queryFn: () =>
      getSportsEventsManagementAction(editionId),

    enabled: Boolean(admin.id),

    staleTime: 60_000,
  });
}

export function useSportsEventsMutations() {
  const queryClient = useQueryClient();

  async function refreshQueries() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["sports-events-management"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["sports-catalog"],
      }),
    ]);
  }

  const createSport = useMutation({
    mutationFn: (input: SportInput) =>
      createSportAction(input),
    onSuccess: refreshQueries,
  });

  const updateSport = useMutation({
    mutationFn: (input: SportUpdateInput) =>
      updateSportAction(input),
    onSuccess: refreshQueries,
  });

  const createEvent = useMutation({
    mutationFn: (input: EventInput) =>
      createChampionshipEventAction(input),
    onSuccess: refreshQueries,
  });

  const updateEvent = useMutation({
    mutationFn: (input: EventUpdateInput) =>
      updateChampionshipEventAction(input),
    onSuccess: refreshQueries,
  });

  return {
    createSport,
    updateSport,
    createEvent,
    updateEvent,

    isPending:
      createSport.isPending ||
      updateSport.isPending ||
      createEvent.isPending ||
      updateEvent.isPending,
  };
}
