"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getParticipantsAction,
  getParticipantAction,
  createParticipantAction,
  updateParticipantAction,
  archiveParticipantAction,
  getCurrentEditionAction,
} from "../actions/participant.actions";
import type {
  ParticipantUpdateDatabaseInput,
} from "../schemas/participant-database.schema";

import type {
  ParticipantFilters,
} from "../types/participant-database.types";

import type {
  ParticipantDatabaseInput,
} from "../schemas/participant-database.schema";

export function useCurrentEdition() {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: ["current-edition", admin.id],
    queryFn: getCurrentEditionAction,
  });
}

export function useParticipantsQuery(
  filters: ParticipantFilters
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "participants",
      admin.id,
      filters,
    ],

    queryFn: () =>
      getParticipantsAction(filters),

    enabled:
      Boolean(filters.editionId) &&
      filters.stateId !== "",

    placeholderData: keepPreviousData,
  });
}

export function useParticipantQuery(id: string) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "participant",
      admin.id,
      id,
    ],

    queryFn: () =>
      getParticipantAction(id),

    enabled: Boolean(id),
  });
}

export function useParticipantMutations() {
  const queryClient = useQueryClient();

  async function invalidate() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["participants"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["participant"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["schools"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["school"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      }),

      queryClient.invalidateQueries({
        queryKey: ["states"],
      }),
    ]);
  }

  const createParticipant = useMutation({
    mutationFn: createParticipantAction,
    onSuccess: invalidate,
  });

  const updateParticipant = useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      // values: ParticipantDatabaseInput;
      values: ParticipantUpdateDatabaseInput;
    }) =>
      updateParticipantAction(id, values),

    onSuccess: invalidate,
  });

  const archiveParticipant = useMutation({
    mutationFn: archiveParticipantAction,
    onSuccess: invalidate,
  });

  return {
    createParticipant,
    updateParticipant,
    archiveParticipant,
  };
}