import {
  describe,
  expect,
  it,
} from "vitest";

import {
  dashboardOperationsFiltersSchema,
  dashboardOperationsSchema,
} from "../schemas/dashboard-operations.schema";

import {
  formatActivityAction,
  formatRelativeActivityTime,
  getDashboardOperationalAlerts,
} from "../utils/dashboard-operations.utils";

import type {
  DashboardOperations,
} from "../types/dashboard-operations.types";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const STATE_ID =
  "10000000-0000-4000-8000-000000000001";

const OTHER_STATE_ID =
  "10000000-0000-4000-8000-000000000002";

const ACTIVITY_ID =
  "20000000-0000-4000-8000-000000000001";

const GENERATED_AT =
  "2026-12-30T18:00:00Z";

function createOperations():
  DashboardOperations {
  return {
    editionId: EDITION_ID,

    stateId: STATE_ID,

    activityScope: "ALL_EDITIONS",

    activityWindowDays: 7,

    registration: {
      status: "REGISTRATION_OPEN",

      enabled: true,

      daysUntilClosing: 5,

      closesAt:
        "2027-01-04T18:00:00Z",

      deadlinePassed: false,
    },

    operations: {
      failedLast24Hours: 2,

      criticalLast24Hours: 1,
    },

    activities: [
      {
        id: ACTIVITY_ID,

        module: "PARTICIPANTS",

        action: "PARTICIPANT_CREATED",

        outcome: "SUCCESS",

        severity: "INFO",

        stateId: STATE_ID,

        stateName: "Ondo",

        occurredAt:
          "2026-12-30T17:55:00Z",
      },
    ],

    generatedAt: GENERATED_AT,
  };
}

function createAnalytics():
  DashboardAnalytics {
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

describe("Dashboard operations filters", () => {
  it("accepts valid filters", () => {
    expect(
      dashboardOperationsFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid identifiers", () => {
    expect(
      dashboardOperationsFiltersSchema.safeParse({
        editionId: "invalid",

        stateId: null,
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied roles", () => {
    expect(
      dashboardOperationsFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ID,

        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });
});

describe("Dashboard operations schema", () => {
  it("accepts valid operations", () => {
    expect(
      dashboardOperationsSchema.safeParse(
        createOperations()
      ).success
    ).toBe(true);
  });

  it("rejects cross-state activity", () => {
    const data = createOperations();

    data.activities[0].stateId =
      OTHER_STATE_ID;

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects unassigned activity in state scope", () => {
    const data = createOperations();

    data.activities[0].stateId = null;

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("accepts national activity scope", () => {
    const data = createOperations();

    data.stateId = null;

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });

  it("rejects duplicate activity identifiers", () => {
    const data = createOperations();

    data.activities.push({
      ...data.activities[0],
    });

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects future activity timestamps", () => {
    const data = createOperations();

    data.activities[0].occurredAt =
      "2026-12-31T18:00:00Z";

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects activity outside the seven-day window", () => {
    const data = createOperations();

    data.activities[0].occurredAt =
      "2026-12-20T18:00:00Z";

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent deadline status", () => {
    const data = createOperations();

    data.registration.deadlinePassed =
      true;

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects negative operation counts", () => {
    const data = createOperations();

    data.operations.failedLast24Hours =
      -1;

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects unexpected sensitive fields", () => {
    const data = createOperations();

    const activity = {
      ...data.activities[0],

      metadata: {
        participantName: "Example",
      },
    };

    expect(
      dashboardOperationsSchema.safeParse({
        ...data,

        activities: [activity],
      }).success
    ).toBe(false);
  });

  it("accepts empty activity", () => {
    const data = createOperations();

    data.activities = [];

    expect(
      dashboardOperationsSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });
});

describe("Dashboard operational alerts", () => {
  it("generates participant compliance alerts", () => {
    const alerts =
      getDashboardOperationalAlerts(
        createAnalytics(),

        createOperations()
      );

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "VERIFICATION_PENDING"
      )?.count
    ).toBe(35);

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "BIOMETRICS_OUTSTANDING"
      )?.count
    ).toBe(25);

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "DOCUMENTS_OUTSTANDING"
      )?.count
    ).toBe(25);

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "ID_CARDS_OUTSTANDING"
      )?.count
    ).toBe(15);
  });

  it("does not use analytics from another state", () => {
    const analytics =
      createAnalytics();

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
          alert.id ===
          "VERIFICATION_PENDING"
      )
    ).toBe(false);
  });

  it("does not use analytics from another edition", () => {
    const analytics =
      createAnalytics();

    analytics.edition.id =
      "30000000-0000-4000-8000-000000000001";

    const alerts =
      getDashboardOperationalAlerts(
        analytics,

        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id ===
          "BIOMETRICS_OUTSTANDING"
      )
    ).toBe(false);
  });

  it("generates registration closing warnings", () => {
    const alerts =
      getDashboardOperationalAlerts(
        undefined,

        createOperations()
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id ===
          "REGISTRATION_CLOSING"
      )
    ).toBe(true);
  });

  it("does not warn when registration is disabled", () => {
    const operations =
      createOperations();

    operations.registration.enabled =
      false;

    const alerts =
      getDashboardOperationalAlerts(
        undefined,

        operations
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id ===
          "REGISTRATION_CLOSING"
      )
    ).toBe(false);
  });

  it("does not warn when closing is more than seven days away", () => {
    const operations =
      createOperations();

    operations.registration.daysUntilClosing =
      10;

    const alerts =
      getDashboardOperationalAlerts(
        undefined,

        operations
      );

    expect(
      alerts.some(
        (alert) =>
          alert.id ===
          "REGISTRATION_CLOSING"
      )
    ).toBe(false);
  });

  it("prioritizes critical alerts", () => {
    const alerts =
      getDashboardOperationalAlerts(
        createAnalytics(),

        createOperations()
      );

    expect(
      alerts[0].severity
    ).toBe("CRITICAL");
  });

  it("identifies expired open registration", () => {
    const operations =
      createOperations();

    operations.registration.closesAt =
      "2026-12-29T18:00:00Z";

    operations.registration.daysUntilClosing =
      -1;

    operations.registration.deadlinePassed =
      true;

    const alerts =
      getDashboardOperationalAlerts(
        undefined,

        operations
      );

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "REGISTRATION_DEADLINE_PASSED"
      )?.severity
    ).toBe("CRITICAL");
  });

  it("labels failed events as all-edition alerts", () => {
    const alerts =
      getDashboardOperationalAlerts(
        undefined,

        createOperations()
      );

    expect(
      alerts.find(
        (alert) =>
          alert.id ===
          "FAILED_OPERATIONS"
      )?.scope
    ).toBe("ALL_EDITIONS");
  });

  it("returns no alerts when no known issues exist", () => {
    const operations =
      createOperations();

    operations.registration.enabled =
      false;

    operations.operations = {
      failedLast24Hours: 0,

      criticalLast24Hours: 0,
    };

    expect(
      getDashboardOperationalAlerts(
        undefined,

        operations
      )
    ).toHaveLength(0);
  });
});

describe("Dashboard activity formatting", () => {
  it("formats audit action names", () => {
    expect(
      formatActivityAction(
        "PARTICIPANT_CREATED"
      )
    ).toBe("Participant created");
  });

  it("preserves ID capitalization", () => {
    expect(
      formatActivityAction(
        "ID_CARD_GENERATED"
      )
    ).toBe("ID card generated");
  });

  it("formats recent activity in minutes", () => {
    expect(
      formatRelativeActivityTime(
        "2026-12-30T17:55:00Z",

        GENERATED_AT
      )
    ).toBe("5 minutes ago");
  });

  it("formats recent activity in hours", () => {
    expect(
      formatRelativeActivityTime(
        "2026-12-30T16:00:00Z",

        GENERATED_AT
      )
    ).toBe("2 hours ago");
  });

  it("formats recent activity in days", () => {
    expect(
      formatRelativeActivityTime(
        "2026-12-28T18:00:00Z",

        GENERATED_AT
      )
    ).toBe("2 days ago");
  });

  it("formats immediate activity", () => {
    expect(
      formatRelativeActivityTime(
        GENERATED_AT,

        GENERATED_AT
      )
    ).toBe("Just now");
  });
});