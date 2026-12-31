import {
  describe,
  expect,
  it,
} from "vitest";

import {
  DASHBOARD_REFRESH_POLICY,
  DASHBOARD_SHARED_QUERY_OPTIONS,
} from "../constants/dashboard-refresh.constants";

import {
  dashboardOperationsSchema,
} from "../schemas/dashboard-operations.schema";

import {
  getDashboardOperationalAlerts,
} from "../utils/dashboard-operations.utils";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

import type {
  DashboardOperations,
} from "../types/dashboard-operations.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const OTHER_EDITION_ID =
  "30000000-0000-4000-8000-000000000001";

const STATE_ID =
  "10000000-0000-4000-8000-000000000001";

const OTHER_STATE_ID =
  "10000000-0000-4000-8000-000000000002";

const GENERATED_AT =
  "2026-12-30T18:00:00Z";

function createAnalytics(): DashboardAnalytics {
  return {
    edition: {
      id: EDITION_ID,
      name: "National Principal Cup 2027",
      year: 2027,
      status: "REGISTRATION_OPEN",
    },

    scope: {
      type: "STATE",
      stateId: STATE_ID,
      stateName: "Ondo",
    },

    participants: {
      total: 100,
      verified: 60,
      pending: 25,
      correctionRequired: 10,
      rejected: 5,
      awaitingVerification: 35,
      verificationReady: 70,
    },

    schools: {
      totalActive: 10,
      participating: 8,
    },

    states: {
      participating: 1,
      totalActive: 1,
    },

    biometrics: {
      enrolled: 75,
      partial: 10,
      exempted: 5,
      notEnrolled: 10,
      hardwareCompliant: 70,
      exemptionCompliant: 5,
      compliant: 75,
      nonCompliant: 25,
    },

    documents: {
      passportCompliant: 90,
      passportMissing: 10,
      formCompliant: 80,
      formMissing: 20,
      fullyCompliant: 75,
      incomplete: 25,
    },

    idCards: {
      active: 45,
      participantsWithCards: 45,
      verifiedWithoutCards: 15,
    },

    generatedAt: GENERATED_AT,
  };
}

function createOperations(): DashboardOperations {
  return {
    editionId: EDITION_ID,

    stateId: STATE_ID,

    activityScope: "ALL_EDITIONS",

    activityWindowDays: 7,

    registration: {
      status: "REGISTRATION_OPEN",
      enabled: true,
      daysUntilClosing: 5,
      closesAt: "2027-01-04T18:00:00Z",
      deadlinePassed: false,
    },

    operations: {
      failedLast24Hours: 0,
      criticalLast24Hours: 0,
    },

    activities: [],

    generatedAt: GENERATED_AT,
  };
}

describe("Dashboard refresh integration", () => {
  it("disables background polling", () => {
    expect(
      DASHBOARD_SHARED_QUERY_OPTIONS
        .refetchIntervalInBackground
    ).toBe(false);
  });

  it("disables automatic retries", () => {
    expect(
      DASHBOARD_SHARED_QUERY_OPTIONS.retry
    ).toBe(false);
  });

  it("refetches when mounted", () => {
    expect(
      DASHBOARD_SHARED_QUERY_OPTIONS.refetchOnMount
    ).toBe("always");
  });

  it("supports focus and reconnect refresh", () => {
    expect(
      DASHBOARD_SHARED_QUERY_OPTIONS
        .refetchOnWindowFocus
    ).toBe(true);

    expect(
      DASHBOARD_SHARED_QUERY_OPTIONS
        .refetchOnReconnect
    ).toBe(true);
  });

  it("does not retain inactive dashboard queries", () => {
    for (
      const policy of Object.values(
        DASHBOARD_REFRESH_POLICY
      )
    ) {
      expect(policy.gcTime).toBe(0);
    }
  });

  it("polls main analytics every two minutes", () => {
    expect(
      DASHBOARD_REFRESH_POLICY
        .ANALYTICS.refetchInterval
    ).toBe(120_000);
  });

  it("polls operations every minute", () => {
    expect(
      DASHBOARD_REFRESH_POLICY
        .OPERATIONS.refetchInterval
    ).toBe(60_000);
  });

  it("does not continuously poll expensive charts", () => {
    expect(
      DASHBOARD_REFRESH_POLICY
        .COMPLIANCE.refetchInterval
    ).toBe(false);

    expect(
      DASHBOARD_REFRESH_POLICY
        .REGISTRATION_TRENDS.refetchInterval
    ).toBe(false);

    expect(
      DASHBOARD_REFRESH_POLICY
        .PARTICIPATION.refetchInterval
    ).toBe(false);
  });

  it("does not continuously poll filter options", () => {
    expect(
      DASHBOARD_REFRESH_POLICY
        .FILTER_OPTIONS.refetchInterval
    ).toBe(false);
  });
});

describe("Dashboard scope integration", () => {
  it("generates alerts from matching analytics", () => {
    const alerts =
      getDashboardOperationalAlerts(
        createAnalytics(),
        createOperations()
      );

    expect(
      alerts.filter(
        (alert) =>
          alert.count !== undefined
      )
    ).toHaveLength(4);
  });

  it("rejects analytics belonging to another state", () => {
    const analytics = createAnalytics();

    analytics.scope.stateId =
      OTHER_STATE_ID;

    const alerts =
      getDashboardOperationalAlerts(
        analytics,
        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id === "VERIFICATION_PENDING"
      )
    ).toBe(false);
  });

  it("rejects analytics belonging to another edition", () => {
    const analytics = createAnalytics();

    analytics.edition.id =
      OTHER_EDITION_ID;

    const alerts =
      getDashboardOperationalAlerts(
        analytics,
        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id === "DOCUMENTS_OUTSTANDING"
      )
    ).toBe(false);
  });

  it("rejects national analytics in a state dashboard", () => {
    const analytics = createAnalytics();

    analytics.scope = {
      type: "NATIONAL",
      stateId: null,
      stateName: null,
    };

    const alerts =
      getDashboardOperationalAlerts(
        analytics,
        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id === "BIOMETRICS_OUTSTANDING"
      )
    ).toBe(false);
  });

  it("preserves deadline alerts when analytics fail", () => {
    const alerts =
      getDashboardOperationalAlerts(
        undefined,
        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id === "REGISTRATION_CLOSING"
      )
    ).toBe(true);
  });

  it("preserves operational failure alerts independently", () => {
    const operations =
      createOperations();

    operations.operations.failedLast24Hours = 3;

    const alerts =
      getDashboardOperationalAlerts(
        undefined,
        operations
      );

    expect(
      alerts.find(
        (alert) =>
          alert.id === "FAILED_OPERATIONS"
      )?.count
    ).toBe(3);
  });

  it("accepts a valid empty activity response", () => {
    expect(
      dashboardOperationsSchema.safeParse(
        createOperations()
      ).success
    ).toBe(true);
  });

  it("rejects activity belonging to another state", () => {
    const operations =
      createOperations();

    operations.activities.push({
      id: "20000000-0000-4000-8000-000000000001",
      module: "PARTICIPANTS",
      action: "PARTICIPANT_CREATED",
      outcome: "SUCCESS",
      severity: "INFO",
      stateId: OTHER_STATE_ID,
      stateName: "Lagos",
      occurredAt: "2026-12-30T17:55:00Z",
    });

    expect(
      dashboardOperationsSchema.safeParse(
        operations
      ).success
    ).toBe(false);
  });
});