import {
  describe,
  expect,
  it,
} from "vitest";

import {
  registrationTrendFiltersSchema,
  registrationTrendsSchema,
} from "../schemas/registration-trends.schema";

import {
  formatRegistrationDate,
  formatRegistrationGrowth,
  getRegistrationChartData,
  getDefaultTrendGranularity,
  getRegistrationGrowthDescription,
} from "../utils/registration-trends.utils";

import type {
  RegistrationTrends,
} from "../types/registration-trends.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const STATE_ID =
  "ef976438-b326-470a-a312-5a93d5a0d889";

function createTrends(): RegistrationTrends {
  const counts = [
    10,
    0,
    15,
    5,
    20,
    10,
    10,
  ];

  return {
    editionId: EDITION_ID,

    stateId: null,

    timezone: "Africa/Lagos",

    days: 7,

    granularity: "DAILY",

    startDate: "2026-12-24",

    endDate: "2026-12-30",

    previousStartDate: "2026-12-17",

    previousEndDate: "2026-12-23",

    totalRegistrations: 70,

    previousRegistrations: 50,

    averageDailyRegistrations: 10,

    growthPercentage: 40,

    peakDay: {
      date: "2026-12-28",

      registrations: 20,
    },

    series: counts.map(
      (registrations, index) => ({
        startDate:
          `2026-12-${24 + index}`,

        endDate:
          `2026-12-${24 + index}`,

        registrations,
      })
    ),

    generatedAt:
      "2026-12-30T12:00:00Z",
  };
}

describe("Registration trend filters", () => {
  it("accepts valid national filters", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        days: 30,

        granularity: "DAILY",
      }).success
    ).toBe(true);
  });

  it("accepts valid state filters", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ID,

        days: 90,

        granularity: "WEEKLY",
      }).success
    ).toBe(true);
  });

  it("rejects unsupported date ranges", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        days: 365,

        granularity: "DAILY",
      }).success
    ).toBe(false);
  });

  it("rejects invalid granularity", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        days: 30,

        granularity: "YEARLY",
      }).success
    ).toBe(false);
  });

  it("rejects invalid edition identifiers", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: "invalid",

        stateId: null,

        days: 30,

        granularity: "DAILY",
      }).success
    ).toBe(false);
  });

  it("rejects unexpected authorization fields", () => {
    expect(
      registrationTrendFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        days: 30,

        granularity: "DAILY",

        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });
});

describe("Registration trend response", () => {
  it("accepts a valid daily series", () => {
    expect(
      registrationTrendsSchema.safeParse(
        createTrends()
      ).success
    ).toBe(true);
  });

  it("accepts a valid weekly series", () => {
    const trends = createTrends();

    trends.granularity = "WEEKLY";

    trends.series = [
      {
        startDate:
          trends.startDate,

        endDate:
          trends.endDate,

        registrations: 70,
      },
    ];

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(true);
  });

  it("rejects inconsistent totals", () => {
    const trends = createTrends();

    trends.totalRegistrations = 100;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects missing calendar dates", () => {
    const trends = createTrends();

    trends.series.splice(1, 1);

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects duplicate calendar dates", () => {
    const trends = createTrends();

    trends.series[1].startDate =
      trends.series[0].startDate;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects invalid period boundaries", () => {
    const trends = createTrends();

    trends.endDate =
      "2026-12-31";

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects negative registration counts", () => {
    const trends = createTrends();

    trends.series[0].registrations = -1;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects incorrect daily averages", () => {
    const trends = createTrends();

    trends.averageDailyRegistrations = 20;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("rejects an incorrect peak day", () => {
    const trends = createTrends();

    trends.peakDay = {
      date: "2026-12-24",

      registrations: 10,
    };

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("accepts null growth with no previous registrations", () => {
    const trends = createTrends();

    trends.previousRegistrations = 0;

    trends.growthPercentage = null;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(true);
  });

  it("rejects growth with a zero denominator", () => {
    const trends = createTrends();

    trends.previousRegistrations = 0;

    trends.growthPercentage = 100;

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(false);
  });

  it("accepts an empty registration period", () => {
    const trends = createTrends();

    trends.totalRegistrations = 0;

    trends.previousRegistrations = 0;

    trends.averageDailyRegistrations = 0;

    trends.growthPercentage = null;

    trends.peakDay = null;

    trends.series =
      trends.series.map(
        (point) => ({
          ...point,

          registrations: 0,
        })
      );

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(true);
  });

  it("accepts a complete registration decline", () => {
    const trends = createTrends();

    trends.totalRegistrations = 0;

    trends.averageDailyRegistrations = 0;

    trends.growthPercentage = -100;

    trends.peakDay = null;

    trends.series =
      trends.series.map(
        (point) => ({
          ...point,

          registrations: 0,
        })
      );

    expect(
      registrationTrendsSchema.safeParse(
        trends
      ).success
    ).toBe(true);
  });

  it("rejects unexpected timezones", () => {
    expect(
      registrationTrendsSchema.safeParse({
        ...createTrends(),

        timezone: "America/New_York",
      }).success
    ).toBe(false);
  });
});

describe("Registration trend utilities", () => {
  it("preserves zero registration days", () => {
    const points =
      getRegistrationChartData(
        createTrends()
      );

    expect(points).toHaveLength(7);

    expect(
      points[1].registrations
    ).toBe(0);
  });

  it("formats positive growth", () => {
    expect(
      formatRegistrationGrowth(40)
    ).toBe("+40%");
  });

  it("formats negative growth", () => {
    expect(
      formatRegistrationGrowth(-25)
    ).toBe("-25%");
  });

  it("formats unavailable growth", () => {
    expect(
      formatRegistrationGrowth(null)
    ).toBe("N/A");
  });

  it("formats zero growth", () => {
    expect(
      formatRegistrationGrowth(0)
    ).toBe("0%");
  });

  it("defaults short periods to daily", () => {
    expect(
      getDefaultTrendGranularity(7)
    ).toBe("DAILY");

    expect(
      getDefaultTrendGranularity(30)
    ).toBe("DAILY");
  });

  it("defaults 90 days to weekly", () => {
    expect(
      getDefaultTrendGranularity(90)
    ).toBe("WEEKLY");
  });

  it("formats calendar dates", () => {
    expect(
      formatRegistrationDate(
        "2026-12-30"
      )
    ).toContain("30");
  });

  it("explains unavailable growth", () => {
    const trends = createTrends();

    trends.previousRegistrations = 0;

    trends.growthPercentage = null;

    expect(
      getRegistrationGrowthDescription(
        trends
      )
    ).toBe(
      "No registrations in the previous period"
    );
  });
});