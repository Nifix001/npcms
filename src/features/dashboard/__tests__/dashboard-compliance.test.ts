import {
  describe,
  expect,
  it,
} from "vitest";

import {
  dashboardComplianceFiltersSchema,
  dashboardComplianceSchema,
} from "../schemas/dashboard-compliance.schema";

import {
  getCompliancePercentage,
  formatCompliancePercentage,
  formatVerificationStatus,
  getVerificationChartData,
  getBiometricChartData,
  getComplianceIssues,
} from "../utils/dashboard-compliance.utils";

import type {
  DashboardCompliance,
} from "../types/dashboard-compliance.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const STATE_ID =
  "ef976438-b326-470a-a312-5a93d5a0d889";

function createCompliance():
  DashboardCompliance {
  return {
    editionId: EDITION_ID,

    stateId: null,

    totalParticipants: 100,

    verification: {
      verified: 60,

      notVerified: 40,

      distribution: [
        {
          status: "VERIFIED",
          count: 60,
        },
        {
          status: "PENDING",
          count: 30,
        },
        {
          status: "REJECTED",
          count: 10,
        },
      ],
    },

    biometrics: {
      compliant: 80,

      hardwareEnrolled: 70,

      approvedExemptions: 10,

      otherCompliant: 0,

      outstanding: 20,
    },

    documents: {
      passportCompliant: 90,

      passportOutstanding: 10,

      formCompliant: 85,

      formOutstanding: 15,

      fullyCompliant: 80,

      outstanding: 20,
    },

    readiness: {
      ready: 70,

      notReady: 30,

      readyForReview: 12,

      verifiedWithGaps: 2,

      ageEligible: 95,

      schoolEligible: 98,

      sportsCompliant: 90,
    },

    generatedAt:
      "2026-12-30T12:00:00Z",
  };
}

describe("Dashboard compliance filters", () => {
  it("accepts national filters", () => {
    expect(
      dashboardComplianceFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,
      }).success
    ).toBe(true);
  });

  it("accepts state filters", () => {
    expect(
      dashboardComplianceFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid state identifiers", () => {
    expect(
      dashboardComplianceFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied roles", () => {
    expect(
      dashboardComplianceFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });
});

describe("Dashboard compliance response", () => {
  it("accepts valid compliance statistics", () => {
    expect(
      dashboardComplianceSchema.safeParse(
        createCompliance()
      ).success
    ).toBe(true);
  });

  it("rejects invalid verification totals", () => {
    const data = createCompliance();

    data.verification.verified = 70;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects duplicate verification statuses", () => {
    const data = createCompliance();

    data.verification.distribution[2].status =
      "PENDING";

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects incorrect distribution totals", () => {
    const data = createCompliance();

    data.verification.distribution[1].count =
      50;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent biometric categories", () => {
    const data = createCompliance();

    data.biometrics.hardwareEnrolled =
      90;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects negative counts", () => {
    const data = createCompliance();

    data.biometrics.outstanding =
      -1;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent passport totals", () => {
    const data = createCompliance();

    data.documents.passportOutstanding =
      20;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent registration form totals", () => {
    const data = createCompliance();

    data.documents.formCompliant =
      95;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects impossible combined document compliance", () => {
    const data = createCompliance();

    data.documents.fullyCompliant =
      95;

    data.documents.outstanding =
      5;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects impossible readiness totals", () => {
    const data = createCompliance();

    data.readiness.ready =
      90;

    data.readiness.notReady =
      10;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects ready-for-review counts above unverified participants", () => {
    const data = createCompliance();

    data.readiness.readyForReview =
      50;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent verified-with-gaps counts", () => {
    const data = createCompliance();

    data.readiness.verifiedWithGaps =
      10;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects eligibility counts above the participant total", () => {
    const data = createCompliance();

    data.readiness.ageEligible =
      110;

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("accepts an empty championship", () => {
    const data = createCompliance();

    data.totalParticipants = 0;

    data.verification = {
      verified: 0,

      notVerified: 0,

      distribution: [],
    };

    data.biometrics = {
      compliant: 0,

      hardwareEnrolled: 0,

      approvedExemptions: 0,

      otherCompliant: 0,

      outstanding: 0,
    };

    data.documents = {
      passportCompliant: 0,

      passportOutstanding: 0,

      formCompliant: 0,

      formOutstanding: 0,

      fullyCompliant: 0,

      outstanding: 0,
    };

    data.readiness = {
      ready: 0,

      notReady: 0,

      readyForReview: 0,

      verifiedWithGaps: 0,

      ageEligible: 0,

      schoolEligible: 0,

      sportsCompliant: 0,
    };

    expect(
      dashboardComplianceSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });
});

describe("Dashboard compliance utilities", () => {
  it("calculates compliance percentages", () => {
    expect(
      getCompliancePercentage(
        80,
        100
      )
    ).toBe(80);
  });

  it("rounds percentages to one decimal place", () => {
    expect(
      getCompliancePercentage(
        2,
        3
      )
    ).toBe(66.7);
  });

  it("handles empty participant populations", () => {
    expect(
      getCompliancePercentage(
        0,
        0
      )
    ).toBeNull();

    expect(
      formatCompliancePercentage(
        0,
        0
      )
    ).toBe("N/A");
  });

  it("formats zero compliance", () => {
    expect(
      formatCompliancePercentage(
        0,
        100
      )
    ).toBe("0%");
  });

  it("formats complete compliance", () => {
    expect(
      formatCompliancePercentage(
        100,
        100
      )
    ).toBe("100%");
  });

  it("formats verification status labels", () => {
    expect(
      formatVerificationStatus(
        "CORRECTION_REQUIRED"
      )
    ).toBe(
      "Correction Required"
    );
  });

  it("preserves verification chart totals", () => {
    const points =
      getVerificationChartData(
        createCompliance()
      );

    expect(
      points.reduce(
        (sum, item) =>
          sum + item.value,
        0
      )
    ).toBe(100);
  });

  it("preserves biometric chart totals", () => {
    const points =
      getBiometricChartData(
        createCompliance()
      );

    expect(
      points.reduce(
        (sum, item) =>
          sum + item.value,
        0
      )
    ).toBe(100);
  });

  it("omits zero-count biometric categories", () => {
    const points =
      getBiometricChartData(
        createCompliance()
      );

    expect(
      points.every(
        (item) =>
          item.value > 0
      )
    ).toBe(true);
  });

  it("sorts outstanding requirements by count", () => {
    const issues =
      getComplianceIssues(
        createCompliance()
      );

    expect(
      issues[0].count
    ).toBe(20);

    expect(
      issues[0].label
    ).toBe(
      "Biometric requirements outstanding"
    );
  });
});