"use client";

import { useMemo } from "react";

import { useAdmin } from "@/providers/admin-provider";

import {
  useNPCMSStore,
  canAccessState,
} from "@/stores/npcms-store";

export function useParticipants() {
  const { admin } = useAdmin();

  const allParticipants = useNPCMSStore(
    (state) => state.participants
  );

  const participants = useMemo(
    () =>
      allParticipants.filter(
        (participant) =>
          !participant.deletedAt &&
          canAccessState(admin, participant.stateId)
      ),
    [allParticipants, admin]
  );

  return participants;
}

export function useParticipant(id: string) {
  const participants = useParticipants();

  return participants.find(
    (participant) => participant.id === id
  );
}
