import {
  describe,
  expect,
  it,
} from "vitest";

import {
  getNullablePercentage,
  getDashboardKpis,
  getDashboardComplianceMetrics,
} from "../utils/dashboard-kpi.utils";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

function createAnalytics(
  stateScope = false
): DashboardAnalytics {
  return {
    edition: {
      id: "bd976438-b326-470a-a312-5a93d5a0d889",
      name: "National Principal Cup 2027",
      year: 2027,
      status: "REGISTRATION_OPEN",
    },

    scope: {
      type: stateScope
        ? "STATE"
        : "NATIONAL",

      stateId: stateScope
        ? "ef976438-b326-470a-a312-5a93d5a0d889"
        : null,

      stateName: stateScope
        ? "Ondo"
        : null,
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
      totalActive: stateScope ? 1 : 37,
      participating: stateScope ? 1 : 10,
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

describe("Dashboard KPI percentages", () => {
  it("returns null for empty denominators", () => {
    expect(
      getNullablePercentage(0, 0)
    ).toBeNull();
  });

  it("returns zero for incomplete compliance", () => {
    expect(
      getNullablePercentage(0, 100)
    ).toBe(0);
  });

  it("returns a valid percentage", () => {
    expect(
      getNullablePercentage(75, 100)
    ).toBe(75);
  });

  it("rounds percentages correctly", () => {
    expect(
      getNullablePercentage(1, 3)
    ).toBe(33.3);
  });
});

describe("National dashboard KPIs", () => {
  it("returns eight national KPI cards", () => {
    expect(
      getDashboardKpis(
        createAnalytics()
      )
    ).toHaveLength(8);
  });

  it("returns the actual participant count", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "participants"
      )?.value
    ).toBe(100);
  });

  it("uses participating schools", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "schools"
      )?.value
    ).toBe(15);
  });

  it("uses the actual state denominator", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    const states = metrics.find(
      (metric) =>
        metric.id === "states"
    );

    expect(states?.value).toBe(10);

    expect(states?.denominator).toBe(37);
  });

  it("uses awaiting verification totals", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      metrics.find(
        (metric) =>
          metric.id ===
            "awaitingVerification"
      )?.value
    ).toBe(35);
  });

  it("uses actual biometric compliance", () => {
    const analytics = createAnalytics();

    analytics.biometrics.enrolled = 80;
    analytics.biometrics.notEnrolled = 5;

    const metrics =
      getDashboardKpis(analytics);

    expect(
      metrics.find(
        (metric) =>
          metric.id === "biometrics"
      )?.value
    ).toBe(75);
  });

  it("uses full document compliance", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "documents"
      )?.value
    ).toBe(75);
  });

  it("uses verified participants for card coverage", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "idCards"
      )?.percentage
    ).toBe(75);
  });

  it("uses unique KPI identifiers", () => {
    const metrics = getDashboardKpis(
      createAnalytics()
    );

    expect(
      new Set(
        metrics.map(
          (metric) => metric.id
        )
      ).size
    ).toBe(metrics.length);
  });

  it("does not mutate the analytics response", () => {
    const analytics = createAnalytics();

    const original =
      JSON.stringify(analytics);

    getDashboardKpis(analytics);

    expect(
      JSON.stringify(analytics)
    ).toBe(original);
  });
});

describe("State dashboard KPIs", () => {
  it("returns seven state KPI cards", () => {
    expect(
      getDashboardKpis(
        createAnalytics(true)
      )
    ).toHaveLength(7);
  });

  it("excludes the national states KPI", () => {
    const metrics = getDashboardKpis(
      createAnalytics(true)
    );

    expect(
      metrics.some(
        (metric) =>
          metric.id === "states"
      )
    ).toBe(false);
  });
});

describe("Dashboard compliance metrics", () => {
  it("returns four compliance metrics", () => {
    expect(
      getDashboardComplianceMetrics(
        createAnalytics()
      )
    ).toHaveLength(4);
  });

  it("uses the correct verification rate", () => {
    const metrics =
      getDashboardComplianceMetrics(
        createAnalytics()
      );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "verification"
      )?.percentage
    ).toBe(60);
  });

  it("uses the correct biometric rate", () => {
    const metrics =
      getDashboardComplianceMetrics(
        createAnalytics()
      );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "biometrics"
      )?.percentage
    ).toBe(75);
  });

  it("uses the correct document rate", () => {
    const metrics =
      getDashboardComplianceMetrics(
        createAnalytics()
      );

    expect(
      metrics.find(
        (metric) =>
          metric.id === "documents"
      )?.percentage
    ).toBe(75);
  });

  it("uses verified participants for ID card coverage", () => {
    const metrics =
      getDashboardComplianceMetrics(
        createAnalytics()
      );

    const coverage = metrics.find(
      (metric) =>
        metric.id === "idCards"
    );

    expect(coverage?.total).toBe(60);

    expect(coverage?.completed).toBe(45);

    expect(coverage?.percentage).toBe(75);
  });
});