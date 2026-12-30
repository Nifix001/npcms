import {
  describe,
  expect,
  it,
} from "vitest";

import {
  dashboardAnalyticsFiltersSchema,
  dashboardAnalyticsSchema,
} from "../schemas/dashboard-analytics.schema";

import {
  calculateDashboardPercentage,
  formatDashboardNumber,
  formatDashboardPercentage,
  getDashboardAnalyticsRates,
} from "../utils/dashboard-analytics.utils";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const STATE_ID =
  "ef976438-b326-470a-a312-5a93d5a0d889";

function createAnalytics(): DashboardAnalytics {
  return {
    edition: {
      id: EDITION_ID,

      name: "National Principal Cup 2027",

      year: 2027,

      status: "REGISTRATION_OPEN",
    },

    scope: {
      type: "NATIONAL",

      stateId: null,

      stateName: null,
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
      totalActive: 20,

      participating: 15,
    },

    states: {
      totalActive: 37,

      participating: 10,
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

    generatedAt:
      "2026-12-30T12:00:00Z",
  };
}

describe("Dashboard analytics filters", () => {
  it("accepts default filters", () => {
    expect(
      dashboardAnalyticsFiltersSchema.safeParse({
        editionId: null,

        stateId: null,
      }).success
    ).toBe(true);
  });

  it("accepts valid edition and state identifiers", () => {
    expect(
      dashboardAnalyticsFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid edition identifiers", () => {
    expect(
      dashboardAnalyticsFiltersSchema.safeParse({
        editionId: "invalid",

        stateId: null,
      }).success
    ).toBe(false);
  });

  it("rejects invalid state identifiers", () => {
    expect(
      dashboardAnalyticsFiltersSchema.safeParse({
        editionId: null,

        stateId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied administrator roles", () => {
    expect(
      dashboardAnalyticsFiltersSchema.safeParse({
        editionId: null,

        stateId: null,

        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });
});

describe("Dashboard analytics response", () => {
  it("accepts valid national analytics", () => {
    expect(
      dashboardAnalyticsSchema.safeParse(
        createAnalytics()
      ).success
    ).toBe(true);
  });

  it("accepts valid state analytics", () => {
    const data = createAnalytics();

    data.scope = {
      type: "STATE",

      stateId: STATE_ID,

      stateName: "Ondo",
    };

    data.states = {
      totalActive: 1,

      participating: 1,
    };

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });

  it("rejects a state scope without a state", () => {
    const data = createAnalytics();

    data.scope.type = "STATE";

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects negative counts", () => {
    const data = createAnalytics();

    data.participants.total = -1;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects fractional counts", () => {
    const data = createAnalytics();

    data.participants.total = 100.5;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent verification totals", () => {
    const data = createAnalytics();

    data.participants.verified = 90;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent pending totals", () => {
    const data = createAnalytics();

    data.participants.awaitingVerification =
      20;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent biometric compliance", () => {
    const data = createAnalytics();

    data.biometrics.compliant = 90;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent passport counts", () => {
    const data = createAnalytics();

    data.documents.passportMissing = 50;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent document compliance", () => {
    const data = createAnalytics();

    data.documents.fullyCompliant = 95;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent ID card coverage", () => {
    const data = createAnalytics();

    data.idCards.participantsWithCards =
      100;

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects multiple states in a state dashboard", () => {
    const data = createAnalytics();

    data.scope = {
      type: "STATE",

      stateId: STATE_ID,

      stateName: "Ondo",
    };

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects unexpected participant-level data", () => {
    expect(
      dashboardAnalyticsSchema.safeParse({
        ...createAnalytics(),

        participantNames: [
          "Example participant",
        ],
      }).success
    ).toBe(false);
  });

  it("rejects invalid timestamps", () => {
    const data = createAnalytics();

    data.generatedAt = "invalid";

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("accepts an edition with no participants", () => {
    const data = createAnalytics();

    data.participants = {
      total: 0,

      verified: 0,

      pending: 0,

      correctionRequired: 0,

      rejected: 0,

      awaitingVerification: 0,

      verificationReady: 0,
    };

    data.schools.participating = 0;

    data.states.participating = 0;

    data.biometrics = {
      enrolled: 0,

      partial: 0,

      exempted: 0,

      notEnrolled: 0,

      hardwareCompliant: 0,

      exemptionCompliant: 0,

      compliant: 0,

      nonCompliant: 0,
    };

    data.documents = {
      passportCompliant: 0,

      passportMissing: 0,

      formCompliant: 0,

      formMissing: 0,

      fullyCompliant: 0,

      incomplete: 0,
    };

    data.idCards = {
      active: 0,

      participantsWithCards: 0,

      verifiedWithoutCards: 0,
    };

    expect(
      dashboardAnalyticsSchema.safeParse(
        data
      ).success
    ).toBe(true);

    expect(
      getDashboardAnalyticsRates(data)
        .verificationRate
    ).toBe(0);
  });
});

describe("Dashboard percentage calculations", () => {
  it("calculates a percentage", () => {
    expect(
      calculateDashboardPercentage(
        60,
        100
      )
    ).toBe(60);
  });

  it("rounds to one decimal place", () => {
    expect(
      calculateDashboardPercentage(
        1,
        3
      )
    ).toBe(33.3);
  });

  it("handles zero denominators", () => {
    expect(
      calculateDashboardPercentage(
        0,
        0
      )
    ).toBe(0);
  });

  it("handles negative values", () => {
    expect(
      calculateDashboardPercentage(
        -10,
        100
      )
    ).toBe(0);
  });

  it("handles non-finite values", () => {
    expect(
      calculateDashboardPercentage(
        Infinity,
        100
      )
    ).toBe(0);
  });

  it("limits percentages to 100", () => {
    expect(
      calculateDashboardPercentage(
        120,
        100
      )
    ).toBe(100);
  });

  it("calculates all dashboard rates", () => {
    expect(
      getDashboardAnalyticsRates(
        createAnalytics()
      )
    ).toEqual({
      verificationRate: 60,

      biometricComplianceRate: 75,

      documentComplianceRate: 75,

      passportComplianceRate: 90,

      registrationFormComplianceRate: 80,

      verificationReadinessRate: 70,

      idCardCoverageRate: 75,
    });
  });
});

describe("Dashboard number formatting", () => {
  it("formats large counts", () => {
    expect(
      formatDashboardNumber(15000)
    ).toBe("15,000");
  });

  it("formats percentages", () => {
    expect(
      formatDashboardPercentage(75.5)
    ).toBe("75.5%");
  });
});