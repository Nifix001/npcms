
"use client";

import { useMemo } from "react";

import { useAdmin } from "@/providers/admin-provider";

import {
  useNPCMSStore,
  canAccessState,
} from "@/stores/npcms-store";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

export function useSchools() {
  const { admin } = useAdmin();

  const schools = useNPCMSStore(
    (state) => state.schools
  );

  return useMemo(
    () =>
      schools.filter(
        (school) =>
          !school.deletedAt &&
          canAccessState(admin, school.stateId)
      ),
    [schools, admin]
  );
}

export function useSchool(id: string) {
  const schools = useSchools();

  return schools.find(
    (school) => school.id === id
  );
}

export function useSchoolParticipants(id: string) {
  const participants = useParticipants();

  return useMemo(
    () =>
      participants.filter(
        (participant) => participant.schoolId === id
      ),
    [participants, id]
  );
}
