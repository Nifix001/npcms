import { z } from "zod";

import {
  REGISTRATION_TREND_GRANULARITIES,
} from "../types/registration-trends.types";

const countSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

const dateSchema = z.iso.date();

const periodSchema = z.union([
  z.literal(7),
  z.literal(30),
  z.literal(90),
]);

const granularitySchema = z.enum(
  REGISTRATION_TREND_GRANULARITIES
);

export const registrationTrendFiltersSchema = z
  .object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),

    days: periodSchema,

    granularity: granularitySchema,
  })
  .strict();

export const registrationTrendPointSchema = z
  .object({
    startDate: dateSchema,

    endDate: dateSchema,

    registrations: countSchema,
  })
  .strict();

export const registrationPeakDaySchema = z
  .object({
    date: dateSchema,

    registrations: countSchema.positive(),
  })
  .strict();

function addDays(
  value: string,
  days: number
): string {
  const date = new Date(
    `${value}T00:00:00Z`
  );

  date.setUTCDate(
    date.getUTCDate() + days
  );

  return date
    .toISOString()
    .slice(0, 10);
}

export const registrationTrendsSchema = z
  .object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),

    timezone: z.literal(
      "Africa/Lagos"
    ),

    days: periodSchema,

    granularity: granularitySchema,

    startDate: dateSchema,

    endDate: dateSchema,

    previousStartDate: dateSchema,

    previousEndDate: dateSchema,

    totalRegistrations: countSchema,

    previousRegistrations: countSchema,

    averageDailyRegistrations:
      z.number().finite().nonnegative(),

    growthPercentage:
      z.number().finite().min(-100).nullable(),

    peakDay:
      registrationPeakDaySchema.nullable(),

    series:
      z.array(
        registrationTrendPointSchema
      ).max(90),

    generatedAt:
      z.iso.datetime({
        offset: true,
      }),
  })
  .strict()
  .superRefine((data, context) => {
    function assertValid(
      valid: boolean,
      message: string,
      path: string[]
    ) {
      if (!valid) {
        context.addIssue({
          code: "custom",

          message,

          path,
        });
      }
    }

    const expectedEndDate =
      addDays(
        data.startDate,
        data.days - 1
      );

    assertValid(
      data.endDate === expectedEndDate,

      "Invalid registration period boundaries.",

      ["endDate"]
    );

    assertValid(
      data.previousStartDate ===
        addDays(
          data.startDate,
          -data.days
        ),

      "Invalid previous period start date.",

      ["previousStartDate"]
    );

    assertValid(
      data.previousEndDate ===
        addDays(
          data.startDate,
          -1
        ),

      "Invalid previous period end date.",

      ["previousEndDate"]
    );

    const bucketSize =
      data.granularity === "DAILY"
        ? 1
        : 7;

    const expectedPoints =
      Math.ceil(
        data.days / bucketSize
      );

    assertValid(
      data.series.length ===
        expectedPoints,

      "Unexpected registration series length.",

      ["series"]
    );

    data.series.forEach(
      (point, index) => {
        const expectedStart =
          addDays(
            data.startDate,
            index * bucketSize
          );

        const possibleEnd =
          addDays(
            expectedStart,
            bucketSize - 1
          );

        const expectedEnd =
          possibleEnd > data.endDate
            ? data.endDate
            : possibleEnd;

        assertValid(
          point.startDate ===
            expectedStart &&
            point.endDate ===
              expectedEnd,

          "Invalid registration series boundaries.",

          ["series", String(index)]
        );
      }
    );

    const seriesTotal =
      data.series.reduce(
        (total, point) =>
          total + point.registrations,
        0
      );

    assertValid(
      seriesTotal ===
        data.totalRegistrations,

      "Registration series does not reconcile.",

      ["series"]
    );

    const expectedAverage =
      Math.round(
        (
          data.totalRegistrations /
          data.days
        ) * 10
      ) / 10;

    assertValid(
      Math.abs(
        data.averageDailyRegistrations -
          expectedAverage
      ) < 0.000001,

      "Invalid average daily registrations.",

      ["averageDailyRegistrations"]
    );

    if (
      data.previousRegistrations === 0
    ) {
      assertValid(
        data.growthPercentage === null,

        "Growth must be null when the previous period is empty.",

        ["growthPercentage"]
      );
    } else {
      const rawGrowth =
        (
          (
            data.totalRegistrations -
            data.previousRegistrations
          ) /
          data.previousRegistrations
        ) * 100;

      // PostgreSQL numeric rounding rounds
      // half values away from zero.

      const expectedGrowth =
        Math.sign(rawGrowth) *
        Math.round(
          Math.abs(rawGrowth) * 10
        ) / 10;

      assertValid(
        data.growthPercentage !== null &&
          Math.abs(
            data.growthPercentage -
              expectedGrowth
          ) <= 0.100001,

        "Invalid registration growth percentage.",

        ["growthPercentage"]
      );
    }

    if (
      data.totalRegistrations === 0
    ) {
      assertValid(
        data.peakDay === null,

        "An empty period cannot have a peak registration day.",

        ["peakDay"]
      );
    } else {
      assertValid(
        data.peakDay !== null &&
          data.peakDay.date >=
            data.startDate &&
          data.peakDay.date <=
            data.endDate &&
          data.peakDay.registrations <=
            data.totalRegistrations,

        "Invalid peak registration day.",

        ["peakDay"]
      );

      if (
        data.peakDay &&
        data.granularity === "DAILY"
      ) {
        const maximum =
          Math.max(
            ...data.series.map(
              (point) =>
                point.registrations
            )
          );

        const peakPoint =
          data.series.find(
            (point) =>
              point.startDate ===
                data.peakDay?.date
          );

        assertValid(
          peakPoint?.registrations ===
            maximum &&
            data.peakDay.registrations ===
              maximum,

          "Peak day does not match the daily series.",

          ["peakDay"]
        );
      }
    }
  });