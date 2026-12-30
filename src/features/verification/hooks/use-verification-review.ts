"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getParticipantVerificationReviewDataAction,
} from "@/features/participants/actions/verification-review.actions";

import {
  reviewParticipantVerificationAction,
} from "@/features/participants/actions/verification.actions";

import {
  getParticipantVerificationReadinessAction,
} from "@/features/settings/actions/eligibility-settings.actions";

import type {
  VerificationDecision,
} from "../types/verification.types";

interface ReviewDecisionInput {
  participantId: string;
  decision: VerificationDecision;
  reviewRemarks: string;
}

async function fetchVerificationReadiness(
  participantId: string
) {
  const result =
    await getParticipantVerificationReadinessAction(
      participantId
    );

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

export function useVerificationReview(
  participantId: string
) {
  const { admin } = useAdmin();

  const queryClient = useQueryClient();

  const reviewQueryKey = [
    "participant-verification-review",
    admin.id,
    participantId,
  ] as const;

  const readinessQueryKey = [
    "participant-verification-readiness",
    admin.id,
    participantId,
  ] as const;

  const reviewQuery = useQuery({
    queryKey: reviewQueryKey,

    queryFn: () =>
      getParticipantVerificationReviewDataAction(
        participantId
      ),

    enabled: Boolean(participantId),
  });

  const readinessQuery = useQuery({
    queryKey: readinessQueryKey,

    queryFn: () =>
      fetchVerificationReadiness(participantId),

    enabled:
      Boolean(participantId) &&
      Boolean(reviewQuery.data?.participant),

    staleTime: 0,

    refetchOnMount: "always",

    refetchOnWindowFocus: true,

    refetchOnReconnect: true,

    retry: false,
  });

  const reviewMutation = useMutation({
    mutationFn: async (
      input: ReviewDecisionInput
    ) => {
      if (input.participantId !== participantId) {
        throw new Error(
          "Participant verification request mismatch."
        );
      }

      if (input.decision === "VERIFIED") {
        const readiness =
          await fetchVerificationReadiness(
            participantId
          );

        queryClient.setQueryData(
          readinessQueryKey,
          readiness
        );

        if (!readiness.ready) {
          throw new Error(
            "Participant verification requirements are incomplete. Review the outstanding requirements."
          );
        }
      }

      return reviewParticipantVerificationAction(
        input
      );
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: reviewQueryKey,
        }),

        queryClient.invalidateQueries({
          queryKey: readinessQueryKey,
        }),

        queryClient.invalidateQueries({
          queryKey: ["participants"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["verification-queue-summary"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);
    },

    onError: async () => {
      await queryClient.invalidateQueries({
        queryKey: readinessQueryKey,
      });
    },
  });

  return {
    ...reviewQuery,

    readiness: readinessQuery.data,

    readinessLoading:
      readinessQuery.isPending,

    readinessRefreshing:
      readinessQuery.isFetching,

    readinessError:
      readinessQuery.error,

    refreshReadiness:
      readinessQuery.refetch,

    reviewMutation,
  };
}