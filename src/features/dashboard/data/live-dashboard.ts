import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import {
  getParticipantName,
  getBiometricStatus,
  type Participant,
  type ActivityLog,
} from "@/features/participants/types/participant.types";

import type {
  DashboardData,
  DashboardActivity,
} from "../types/dashboard.types";

import type {
  School,
} from "@/features/schools/types/school.types";

export function buildDashboardData(
  participants: Participant[],
  activities: ActivityLog[],
  stateCode: string,
  schools: School[]
): DashboardData {
  const records = participants.filter(
    (p) =>
      !p.deletedAt &&
      p.edition === 2027 &&
      (stateCode === "all" || p.stateId === stateCode)
  );

  const activeSchools = schools.filter(
    (school) =>
      !school.deletedAt &&
      (
        stateCode === "all" ||
        school.stateId === stateCode
      )
  );

  const schoolKeys = new Set(
    records.map(
      (participant) =>
        `${participant.stateId}:${participant.schoolName.toLowerCase()}`
    )
  );

  const verified = records.filter(
    (p) => p.verificationStatus === "VERIFIED"
  );

  const rejected = records.filter(
    (p) => p.verificationStatus === "REJECTED"
  );

  const pending = records.filter(
    (p) =>
      p.verificationStatus === "PENDING" ||
      p.verificationStatus === "CORRECTION_REQUIRED"
  );

  
const groups =
  stateCode === "all"
    ? NIGERIAN_STATES.map((state) => ({
        id: state.code,
        name: state.name,

        schools: activeSchools.filter(
          (school) => school.stateId === state.code
        ).length,

        records: records.filter(
          (participant) =>
            participant.stateId === state.code
        ),
      }))
    : activeSchools.map((school) => ({
        id: school.id,
        name: school.name,
        schools: 1,

        records: records.filter(
          (participant) =>
            participant.schoolId === school.id
        ),
      }));


  const now = new Date();

  const trends = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 5 + index,
      1
    );

    const matchesMonth = (value: string) => {
      const target = new Date(value);

      return (
        target.getMonth() === date.getMonth() &&
        target.getFullYear() === date.getFullYear()
      );
    };

    return {
      month: date.toLocaleString("en", {
        month: "short",
      }),

      registered: records.filter(
        (p) => matchesMonth(p.createdAt)
      ).length,

      verified: verified.filter(
        (p) =>
          p.verifiedAt &&
          matchesMonth(p.verifiedAt)
      ).length,
    };
  });

  const recentActivities: DashboardActivity[] = activities
    .filter(
      (activity) =>
        stateCode === "all" ||
        activity.stateId === stateCode
    )
    .slice(0, 5)
    .map((activity) => ({
      id: activity.id,

      type:
        activity.action === "VERIFY_PARTICIPANT"
          ? "VERIFICATION"
          : activity.action === "BIOMETRIC_UPDATE"
            ? "BIOMETRIC"
            : "REGISTRATION",

      title: activity.action.replaceAll("_", " "),
      description: activity.description,
      timestamp: activity.createdAt,
    }));

  return {
    stats: {
      totalParticipants: records.length,
      totalSchools: activeSchools.length,
      verifiedParticipants: verified.length,
      pendingParticipants: pending.length,
      rejectedParticipants: rejected.length,
    },

    trends,

    biometrics: {
      enrolled: records.filter(
        (p) => getBiometricStatus(p.biometrics) === "ENROLLED"
      ).length,

      partial: records.filter(
        (p) => getBiometricStatus(p.biometrics) === "PARTIAL"
      ).length,

      exempted: records.filter(
        (p) => getBiometricStatus(p.biometrics) === "EXEMPTED"
      ).length,

      notEnrolled: records.filter(
        (p) => getBiometricStatus(p.biometrics) === "NOT_ENROLLED"
      ).length,
    },

    registrationSummary: groups.map((group) => ({
      id: String(group.id),
      name: group.name,
      participants: group.records.length,
      schools: group.schools,

      verified: group.records.filter(
        (p) => p.verificationStatus === "VERIFIED"
      ).length,

      pending: group.records.filter(
        (p) =>
          p.verificationStatus === "PENDING" ||
          p.verificationStatus === "CORRECTION_REQUIRED"
      ).length,

      rejected: group.records.filter(
        (p) => p.verificationStatus === "REJECTED"
      ).length,
    })),

    recentParticipants: [...records]
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        registrationId: p.registrationId,
        fullName: getParticipantName(p),
        school: p.schoolName,
        state: getStateName(p.stateId) ?? "",
        status: p.verificationStatus,
        registeredAt: p.createdAt,
      })),

    recentActivities,
  };
}
