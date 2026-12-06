import { NIGERIAN_STATES } from "@/constants/states";

import type {
  DashboardData,
  DashboardStats,
  BiometricStats,
  RegistrationTrend,
  RegistrationSummary,
  RecentParticipant,
  DashboardActivity,
} from "../types/dashboard.types";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
];

const MOCK_NAMES = [
  "Samuel Adebayo",
  "David Okafor",
  "Joseph Ibrahim",
  "Emmanuel Adeyemi",
  "Daniel Eze",
];

function distribute(total: number, weights: number[]) {
  const weightSum = weights.reduce((a, b) => a + b, 0);

  const values = weights.map((weight) =>
    Math.floor((total * weight) / weightSum)
  );

  values[values.length - 1] +=
    total - values.reduce((a, b) => a + b, 0);

  return values;
}

function createStateData(
  code: string,
  name: string,
  index: number
): DashboardData {
  const total = 180 + ((index * 137) % 900);

  const verified = Math.floor(total * 0.72);
  const rejected = Math.floor(total * 0.02);
  const pending = total - verified - rejected;

  const schools = Math.ceil(total / 18);

  const stats: DashboardStats = {
    totalParticipants: total,
    totalSchools: schools,
    verifiedParticipants: verified,
    pendingParticipants: pending,
    rejectedParticipants: rejected,
  };

  const enrolled = Math.floor(total * 0.64);
  const partial = Math.floor(total * 0.12);
  const exempted = Math.floor(total * 0.04);

  const biometrics: BiometricStats = {
    enrolled,
    partial,
    exempted,
    notEnrolled:
      total - enrolled - partial - exempted,
  };

  const monthlyVerified = distribute(
    verified,
    [1, 2, 2, 3, 4, 5]
  );

  const monthlyUnverified = distribute(
    total - verified,
    [1, 2, 3, 3, 4, 5]
  );

  const trends: RegistrationTrend[] = MONTHS.map(
    (month, i) => ({
      month,
      registered:
        monthlyVerified[i] + monthlyUnverified[i],
      verified: monthlyVerified[i],
    })
  );

  const schoolNames = [
    "Government College",
    "Community High School",
    "Unity Secondary School",
    "Model Secondary School",
  ];

  const schoolVerified = distribute(
    verified,
    [4, 3, 2, 1]
  );

  const schoolPending = distribute(
    pending,
    [4, 3, 2, 1]
  );

  const schoolRejected = distribute(
    rejected,
    [4, 3, 2, 1]
  );

  const registrationSummary: RegistrationSummary[] =
    schoolNames.map((school, i) => ({
      id: `${code}-school-${i + 1}`,
      name: `${school}, ${name}`,
      participants:
        schoolVerified[i] +
        schoolPending[i] +
        schoolRejected[i],
      verified: schoolVerified[i],
      pending: schoolPending[i],
      rejected: schoolRejected[i],
    }));

  const recentParticipants: RecentParticipant[] =
    MOCK_NAMES.map((fullName, i) => ({
      id: `${code}-participant-${i + 1}`,
      registrationId:
        `NPC-2027-${code}-${String(i + 1).padStart(6, "0")}`,
      fullName,
      school: schoolNames[i % schoolNames.length],
      state: name,
      status:
        i === 3
          ? "REJECTED"
          : i % 2 === 0
            ? "VERIFIED"
            : "PENDING",
      registeredAt:
        `2027-06-${String(25 - i).padStart(2, "0")}T10:00:00Z`,
    }));

  const recentActivities: DashboardActivity[] = [
    {
      id: `${code}-activity-1`,
      type: "REGISTRATION",
      title: "New participant registered",
      description: `A participant was registered in ${name}.`,
      timestamp: "2027-06-25T10:30:00Z",
    },
    {
      id: `${code}-activity-2`,
      type: "VERIFICATION",
      title: "Participant verified",
      description: `${name} administrator approved a registration.`,
      timestamp: "2027-06-25T10:15:00Z",
    },
    {
      id: `${code}-activity-3`,
      type: "BIOMETRIC",
      title: "Fingerprint enrolment completed",
      description: "Both thumbprints were enrolled.",
      timestamp: "2027-06-25T09:45:00Z",
    },
    {
      id: `${code}-activity-4`,
      type: "IMPORT",
      title: "Bulk registration completed",
      description: `Participant records imported in ${name}.`,
      timestamp: "2027-06-25T09:00:00Z",
    },
    {
      id: `${code}-activity-5`,
      type: "DOCUMENT",
      title: "Supporting document uploaded",
      description: "Signed registration form uploaded.",
      timestamp: "2027-06-24T14:00:00Z",
    },
  ];

  return {
    stats,
    trends,
    biometrics,
    registrationSummary,
    recentParticipants,
    recentActivities,
  };
}

const stateData = Object.fromEntries(
  NIGERIAN_STATES.map((state, index) => [
    state.code,
    createStateData(state.code, state.name, index),
  ])
) as Record<string, DashboardData>;

function createNationalData(): DashboardData {
  const records = Object.values(stateData);

  const stats = records.reduce<DashboardStats>(
    (acc, data) => ({
      totalParticipants:
        acc.totalParticipants +
        data.stats.totalParticipants,

      totalSchools:
        acc.totalSchools +
        data.stats.totalSchools,

      verifiedParticipants:
        acc.verifiedParticipants +
        data.stats.verifiedParticipants,

      pendingParticipants:
        acc.pendingParticipants +
        data.stats.pendingParticipants,

      rejectedParticipants:
        acc.rejectedParticipants +
        data.stats.rejectedParticipants,
    }),
    {
      totalParticipants: 0,
      totalSchools: 0,
      verifiedParticipants: 0,
      pendingParticipants: 0,
      rejectedParticipants: 0,
    }
  );

  const biometrics = records.reduce<BiometricStats>(
    (acc, data) => ({
      enrolled: acc.enrolled + data.biometrics.enrolled,
      partial: acc.partial + data.biometrics.partial,
      exempted: acc.exempted + data.biometrics.exempted,
      notEnrolled:
        acc.notEnrolled + data.biometrics.notEnrolled,
    }),
    {
      enrolled: 0,
      partial: 0,
      exempted: 0,
      notEnrolled: 0,
    }
  );

  const trends = MONTHS.map((month, index) => ({
    month,
    registered: records.reduce(
      (sum, data) =>
        sum + data.trends[index].registered,
      0
    ),
    verified: records.reduce(
      (sum, data) =>
        sum + data.trends[index].verified,
      0
    ),
  }));

  const registrationSummary = NIGERIAN_STATES.map(
    (state) => {
      const data = stateData[state.code];

      return {
        id: state.code,
        name: state.name,
        participants: data.stats.totalParticipants,
        schools: data.stats.totalSchools,
        verified: data.stats.verifiedParticipants,
        pending: data.stats.pendingParticipants,
        rejected: data.stats.rejectedParticipants,
      };
    }
  );

  const recentParticipants = records
    .flatMap((data) => data.recentParticipants)
    .sort((a, b) =>
      b.registeredAt.localeCompare(a.registeredAt)
    )
    .slice(0, 5);

  const recentActivities = records
    .flatMap((data) => data.recentActivities)
    .sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp)
    )
    .slice(0, 5);

  return {
    stats,
    biometrics,
    trends,
    registrationSummary,
    recentParticipants,
    recentActivities,
  };
}

const nationalData = createNationalData();

export function getDashboardData(
  stateCode: string = "all"
): DashboardData {
  if (stateCode === "all") {
    return nationalData;
  }

  const data = stateData[stateCode];

  if (!data) {
    throw new Error(`Unknown state code: ${stateCode}`);
  }

  return data;
}
