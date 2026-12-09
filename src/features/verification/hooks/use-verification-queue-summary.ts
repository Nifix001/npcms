"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getVerificationQueueSummaryAction,
} from "@/features/participants/actions/verification-queue.actions";

export function useVerificationQueueSummary(
  editionId: string,
  stateId: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "verification-queue-summary",
      admin.id,
      editionId,
      stateId,
    ],
    queryFn: () =>
      getVerificationQueueSummaryAction({
        editionId,
        stateId,
      }),
    enabled: Boolean(editionId) && Boolean(stateId),
  });
}
