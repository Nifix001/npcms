import type {
  RegistrationTrends,
  RegistrationChartPoint,
  RegistrationTrendPeriod,
} from "../types/registration-trends.types";

export function formatRegistrationDate(
  value: string,
  includeYear = false
): string {
  return new Intl.DateTimeFormat(
    "en-NG",
    {
      day: "numeric",

      month: "short",

      ...(includeYear
        ? { year: "numeric" as const }
        : {}),

      timeZone: "Africa/Lagos",
    }
  ).format(
    new Date(
      `${value}T00:00:00Z`
    )
  );
}

export function formatRegistrationDateRange(
  startDate: string,
  endDate: string
): string {
  if (startDate === endDate) {
    return formatRegistrationDate(
      startDate,
      true
    );
  }

  return (
    `${formatRegistrationDate(
      startDate,
      true
    )} – ${formatRegistrationDate(
      endDate,
      true
    )}`
  );
}

export function getRegistrationChartData(
  trends: RegistrationTrends
): RegistrationChartPoint[] {
  return trends.series.map(
    (point) => ({
      label:
        formatRegistrationDate(
          point.startDate
        ),

      periodLabel:
        formatRegistrationDateRange(
          point.startDate,
          point.endDate
        ),

      registrations:
        point.registrations,
    })
  );
}

export function formatRegistrationGrowth(
  growth: number | null
): string {
  if (growth === null) {
    return "N/A";
  }

  const value =
    new Intl.NumberFormat(
      "en-NG",
      {
        maximumFractionDigits: 1,
      }
    ).format(growth);

  return (
    `${growth > 0 ? "+" : ""}${value}%`
  );
}

export function getDefaultTrendGranularity(
  days: RegistrationTrendPeriod
) {
  return days === 90
    ? "WEEKLY" as const
    : "DAILY" as const;
}

export function getRegistrationGrowthDescription(
  trends: RegistrationTrends
): string {
  if (
    trends.previousRegistrations === 0
  ) {
    return trends.totalRegistrations > 0
      ? "No registrations in the previous period"
      : "No registrations in either period";
  }

  if (
    trends.growthPercentage === 0
  ) {
    return "Unchanged from the previous period";
  }

  return "Compared with the previous equivalent period";
}