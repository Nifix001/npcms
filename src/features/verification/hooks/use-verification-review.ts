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

import type {
  VerificationDecision,
} from "../types/verification.types";

interface ReviewDecisionInput {
  participantId: string;
  decision: VerificationDecision;
  reviewRemarks: string;
}

export function useVerificationReview(participantId: string) {
  const { admin } = useAdmin();
  const queryClient = useQueryClient();

  const reviewQuery = useQuery({
    queryKey: [
      "participant-verification-review",
      admin.id,
      participantId,
    ],
    queryFn: () =>
      getParticipantVerificationReviewDataAction(participantId),
    enabled: Boolean(participantId),
  });

  const reviewMutation = useMutation({
    mutationFn: (input: ReviewDecisionInput) =>
      reviewParticipantVerificationAction(input),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "participant-verification-review",
            admin.id,
            participantId,
          ],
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
  });

  return {
    ...reviewQuery,
    reviewMutation,
  };
}
