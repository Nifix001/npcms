"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getBiometricCaptureIndicatorsAction,
  getBiometricQueueSummaryAction,
  getParticipantBiometricDataAction,
} from "../actions/biometric-query.actions";

export function useParticipantBiometricData(
  participantId: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "participant-biometric-data",
      admin.id,
      participantId,
    ],
    queryFn: () =>
      getParticipantBiometricDataAction(participantId),
    enabled: Boolean(participantId),
  });
}

export function useBiometricCaptureIndicators(
  participantIds: string[]
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "biometric-capture-indicators",
      admin.id,
      participantIds,
    ],
    queryFn: () =>
      getBiometricCaptureIndicatorsAction({
        participantIds,
      }),
    enabled: participantIds.length > 0,
  });
}

export function useBiometricQueueSummary(
  editionId: string,
  stateId: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "biometric-queue-summary",
      admin.id,
      editionId,
      stateId,
    ],
    queryFn: () =>
      getBiometricQueueSummaryAction({
        editionId,
        stateId,
      }),
    enabled: Boolean(editionId) && Boolean(stateId),
  });
}
