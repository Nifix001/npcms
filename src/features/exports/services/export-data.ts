import type { AdminProfile } from "@/types/auth.types";

import type {
  Participant,
} from "@/features/participants/types/participant.types";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import type {
  School,
} from "@/features/schools/types/school.types";

import {
  getStateName,
} from "@/constants/states";

import type {
  ExportFilters,
  ExportRow,
} from "../types/export.types";

function canAccessState(
  admin: AdminProfile,
  stateId: string
): boolean {
  if (
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN"
  ) {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateId === stateId
  );
}

function maskNin(nin: string): string {
  if (!/^\d{11}$/.test(nin)) {
    return "";
  }

  return `*******${nin.slice(-4)}`;
}

export function filterParticipants(
  participants: Participant[],
  filters: ExportFilters,
  admin: AdminProfile
): Participant[] {
  const search = filters.search.trim().toLowerCase();

  return participants.filter((participant) => {
    if (participant.deletedAt) return false;

    if (!canAccessState(admin, participant.stateId)) {
      return false;
    }

    if (
      filters.stateId !== "all" &&
      participant.stateId !== filters.stateId
    ) {
      return false;
    }

    if (
      filters.schoolId !== "all" &&
      participant.schoolId !== filters.schoolId
    ) {
      return false;
    }

    if (
      filters.verificationStatus !== "all" &&
      participant.verificationStatus !==
        filters.verificationStatus
    ) {
      return false;
    }

    if (
      filters.biometricStatus !== "all" &&
      participant.biometricStatus !==
        filters.biometricStatus
    ) {
      return false;
    }

    if (search) {
      const searchable = [
        getParticipantName(participant),
        participant.registrationId,
        participant.schoolName,
      ]
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(search)) {
        return false;
      }
    }

    return true;
  });
}

export function buildParticipantExportRows(
  participants: Participant[]
): ExportRow[] {
  return participants.map((participant) => ({
    registrationId: participant.registrationId,
    fullName: getParticipantName(participant),
    schoolName: participant.schoolName,

    state:
      getStateName(participant.stateId) ??
      participant.stateId,

    verificationStatus:
      participant.verificationStatus,

    biometricStatus:
      participant.biometricStatus,

    dateOfBirth: participant.dateOfBirth,
    position: participant.position,
    jerseyNumber: participant.jerseyNumber,
    admissionNumber: participant.admissionNumber,

    maskedNin: maskNin(participant.nin),

    registeredAt: participant.createdAt,
  }));
}

export function buildSchoolExportRows(
  schools: School[],
  participants: Participant[],
  filters: ExportFilters,
  admin: AdminProfile
): ExportRow[] {
  const search = filters.search.trim().toLowerCase();

  const authorizedParticipants = participants.filter(
    (participant) =>
      !participant.deletedAt &&
      canAccessState(admin, participant.stateId)
  );

  return schools
    .filter((school) => {
      if (school.deletedAt) return false;

      if (!canAccessState(admin, school.stateId)) {
        return false;
      }

      if (
        filters.stateId !== "all" &&
        school.stateId !== filters.stateId
      ) {
        return false;
      }

      if (
        filters.schoolId !== "all" &&
        school.id !== filters.schoolId
      ) {
        return false;
      }

      if (search) {
        return [
          school.name,
          school.schoolCode,
          school.lga,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);
      }

      return true;
    })
    .map((school) => {
      const schoolParticipants =
        authorizedParticipants.filter(
          (participant) =>
            participant.schoolId === school.id &&
            participant.stateId === school.stateId
        );

      return {
        schoolCode: school.schoolCode,
        name: school.name,

        state:
          getStateName(school.stateId) ??
          school.stateId,

        lga: school.lga,
        schoolType: school.schoolType,
        address: school.address,

        totalParticipants:
          schoolParticipants.length,

        verifiedParticipants:
          schoolParticipants.filter(
            (participant) =>
              participant.verificationStatus ===
              "VERIFIED"
          ).length,
      };
    });
}