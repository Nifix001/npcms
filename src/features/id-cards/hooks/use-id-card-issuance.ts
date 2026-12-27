"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getIdCardEligibilityAction,
  issueParticipantIdCardAction,
} from "../actions/id-card-issuance.actions";

import type {
  IdCardIssuanceRequest,
} from "../types/id-card-issuance.types";

export const idCardIssuanceKeys = {
  all: ["id-card-issuance"] as const,

  scope: (scopeKey: string) =>
    [
      ...idCardIssuanceKeys.all,
      scopeKey,
    ] as const,

  eligibility: (
    scopeKey: string,
    participantId: string
  ) =>
    [
      ...idCardIssuanceKeys.scope(scopeKey),
      "eligibility",
      participantId,
    ] as const,
};

export function useIdCardEligibility(
  scopeKey: string,
  participantId: string,
  enabled = true
) {
  return useQuery({
    queryKey:
      idCardIssuanceKeys.eligibility(
        scopeKey,
        participantId
      ),

    enabled:
      enabled &&
      Boolean(scopeKey) &&
      Boolean(participantId),

    staleTime: 0,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    retry: false,

    queryFn: async () => {
      const result =
        await getIdCardEligibilityAction({
          participantId,
        });

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },
  });
}

export function useIssueParticipantIdCard(
  scopeKey: string
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: IdCardIssuanceRequest
    ) => {
      const result =
        await issueParticipantIdCardAction(
          input
        );

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    retry: false,

    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey:
            idCardIssuanceKeys.eligibility(
              scopeKey,
              result.participantId
            ),
        }),

        queryClient.invalidateQueries({
          queryKey: ["id-cards"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["participants"],
        }),
      ]);
    },
  });
}