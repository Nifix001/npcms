"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getPhotoManagementParticipantAction,
} from "../actions/photo.actions";

export function usePhotoManagementParticipant(
  participantId: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "photo-management-participant",
      admin.id,
      participantId,
    ],
    queryFn: () =>
      getPhotoManagementParticipantAction(participantId),
    enabled: Boolean(participantId),
  });
}
