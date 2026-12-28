"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getParticipantIdCardLifecycleAction,
  reissueParticipantIdCardAction,
} from "../actions/id-card-lifecycle.actions";

import {
  revokeIdCardAction,
} from "../actions/id-card-revocation.actions";

import type {
  IdCardReissuanceRequest,
} from "../types/id-card-lifecycle.types";

export const idCardLifecycleKeys = {
  all: [
    "id-card-lifecycle",
  ] as const,

  participant: (
    scopeKey: string,
    participantId: string
  ) => [
    ...idCardLifecycleKeys.all,

    scopeKey,

    participantId,
  ] as const,
};

export function useParticipantIdCardLifecycle(
  scopeKey: string,
  participantId: string,
  enabled = true
) {
  return useQuery({
    queryKey:
      idCardLifecycleKeys.participant(
        scopeKey,
        participantId
      ),

    queryFn: async () => {
      const result =
        await getParticipantIdCardLifecycleAction({
          participantId,
        });

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    enabled:
      enabled &&
      Boolean(participantId),

    staleTime: 0,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    retry: false,
  });
}

export function useReissueParticipantIdCard() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: async (
      input: IdCardReissuanceRequest
    ) => {
      const result =
        await reissueParticipantIdCardAction(
          input
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    retry: false,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            idCardLifecycleKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "id-card-issuance",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "id-cards",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "participants",
          ],
        }),
      ]);
    },
  });
}

export function useRevokeParticipantIdCard() {
  const queryClient =
    useQueryClient();

  return useMutation({
    mutationFn: async (
      input: {
        cardId: string;
        reason: string;
      }
    ) => {
      const result =
        await revokeIdCardAction(
          input
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    retry: false,

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            idCardLifecycleKeys.all,
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "id-card-issuance",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "id-cards",
          ],
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "participants",
          ],
        }),
      ]);
    },
  });
}