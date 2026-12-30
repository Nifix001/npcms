"use client";

import { useState } from "react";

import {
  Activity,
  AlertCircle,
  CalendarDays,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Skeleton,
} from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import {
  useRegistrationTrends,
} from "../hooks/use-registration-trends";

import {
  REGISTRATION_TREND_PERIODS,
} from "../types/registration-trends.types";

import type {
  RegistrationTrendPeriod,
  RegistrationTrendGranularity,
  RegistrationChartPoint,
} from "../types/registration-trends.types";

import {
  formatRegistrationDate,
  formatRegistrationDateRange,
  formatRegistrationGrowth,
  getRegistrationChartData,
  getDefaultTrendGranularity,
  getRegistrationGrowthDescription,
} from "../utils/registration-trends.utils";

import {
  formatDashboardNumber,
  formatDashboardTimestamp,
} from "../utils/dashboard-analytics.utils";

interface LiveRegistrationTrendsProps {
  administratorId: string;

  editionId: string;

  stateId: string | null;
}

interface RegistrationTooltipProps {
  active?: boolean;

  payload?: readonly {
    payload?: RegistrationChartPoint;
  }[];
}

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

function RegistrationTooltip({
  active,
  payload,
}: RegistrationTooltipProps) {
  const point =
    payload?.[0]?.payload;

  if (
    !active ||
    !point
  ) {
    return null;
  }

  return (
    <div className="rounded-lg border bg-popover p-3 text-popover-foreground shadow-md">
      <p className="text-xs text-muted-foreground">
        {point.periodLabel}
      </p>

      <p className="mt-1 text-sm font-semibold">
        {formatDashboardNumber(
          point.registrations
        )}{" "}
        registrations
      </p>
    </div>
  );
}

export function LiveRegistrationTrends({
  administratorId,
  editionId,
  stateId,
}: LiveRegistrationTrendsProps) {
  const [days, setDays] =
    useState<RegistrationTrendPeriod>(
      30
    );

  const [
    granularity,
    setGranularity,
  ] = useState<
    RegistrationTrendGranularity
  >("DAILY");

  const query =
    useRegistrationTrends(
      administratorId,
      {
        editionId,

        stateId,

        days,

        granularity,
      }
    );

  const trends = query.data;

  const validResponse =
    trends !== undefined &&
    trends.editionId === editionId &&
    trends.stateId === stateId &&
    trends.days === days &&
    trends.granularity === granularity;

  const chartData =
    trends && validResponse
      ? getRegistrationChartData(
          trends
        )
      : [];

  const growth =
    trends?.growthPercentage ?? null;

  const GrowthIcon =
    growth !== null && growth < 0
      ? TrendingDown
      : TrendingUp;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-1">
            <CardTitle>
              Registration trends
            </CardTitle>

            <CardDescription>
              Participant registration activity
              within the selected championship
              and geographical scope.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="registration-trend-period"
              className="sr-only"
            >
              Registration period
            </label>

            <select
              id="registration-trend-period"
              className={SELECT_CLASS}
              value={days}
              onChange={(event) => {
                const selected =
                  REGISTRATION_TREND_PERIODS.find(
                    (period) =>
                      period ===
                      Number(
                        event.target.value
                      )
                  );

                if (!selected) {
                  return;
                }

                setDays(selected);

                setGranularity(
                  getDefaultTrendGranularity(
                    selected
                  )
                );
              }}
            >
              <option value={7}>
                Last 7 days
              </option>

              <option value={30}>
                Last 30 days
              </option>

              <option value={90}>
                Last 90 days
              </option>
            </select>

            <label
              htmlFor="registration-trend-granularity"
              className="sr-only"
            >
              Registration aggregation
            </label>

            <select
              id="registration-trend-granularity"
              className={SELECT_CLASS}
              value={granularity}
              onChange={(event) => {
                const value =
                  event.target.value;

                if (
                  value === "DAILY" ||
                  value === "WEEKLY"
                ) {
                  setGranularity(
                    value
                  );
                }
              }}
            >
              <option value="DAILY">
                Daily
              </option>

              <option value="WEEKLY">
                Weekly
              </option>
            </select>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Refresh registration trends"
              disabled={query.isFetching}
              onClick={() => {
                void query.refetch();
              }}
            >
              <RefreshCw
                className={cn(
                  "size-4",

                  query.isFetching &&
                    "animate-spin"
                )}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {query.isPending ? (
          <div
            role="status"
            aria-label="Loading registration trends"
            className="space-y-5"
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from(
                { length: 4 },
                (_, index) => (
                  <Skeleton
                    key={index}
                    className="h-24 w-full rounded-lg"
                  />
                )
              )}
            </div>

            <Skeleton className="h-72 w-full rounded-lg" />
          </div>
        ) : query.isError ||
          !trends ||
          !validResponse ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-12 text-center"
          >
            <AlertCircle
              className="size-8 text-destructive"
              aria-hidden="true"
            />

            <p className="font-medium">
              Registration trends unavailable
            </p>

            <p className="text-sm text-muted-foreground">
              The latest registration activity
              could not be retrieved.
            </p>

            <Button
              type="button"
              variant="outline"
              disabled={query.isFetching}
              onClick={() => {
                void query.refetch();
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Registrations
                  </p>

                  <Users
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>

                <p className="text-2xl font-semibold tabular-nums">
                  {formatDashboardNumber(
                    trends.totalRegistrations
                  )}
                </p>

                <p className="text-xs text-muted-foreground">
                  Last {trends.days} days
                </p>
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Registration growth
                  </p>

                  <GrowthIcon
                    className={cn(
                      "size-4",

                      growth === null ||
                        growth === 0
                        ? "text-muted-foreground"
                        : growth > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-destructive"
                    )}
                    aria-hidden="true"
                  />
                </div>

                <p
                  className={cn(
                    "text-2xl font-semibold tabular-nums",

                    growth !== null &&
                      growth > 0 &&
                      "text-emerald-600 dark:text-emerald-400",

                    growth !== null &&
                      growth < 0 &&
                      "text-destructive"
                  )}
                >
                  {formatRegistrationGrowth(
                    growth
                  )}
                </p>

                <p className="text-xs text-muted-foreground">
                  {getRegistrationGrowthDescription(
                    trends
                  )}
                </p>
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Daily average
                  </p>

                  <Activity
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>

                <p className="text-2xl font-semibold tabular-nums">
                  {trends.averageDailyRegistrations.toLocaleString(
                    "en-NG",
                    {
                      maximumFractionDigits: 1,
                    }
                  )}
                </p>

                <p className="text-xs text-muted-foreground">
                  Registrations per calendar day
                </p>
              </div>

              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    Peak registration day
                  </p>

                  <CalendarDays
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>

                <p className="text-2xl font-semibold tabular-nums">
                  {trends.peakDay
                    ? formatDashboardNumber(
                        trends.peakDay.registrations
                      )
                    : "—"}
                </p>

                <p className="text-xs text-muted-foreground">
                  {trends.peakDay
                    ? formatRegistrationDate(
                        trends.peakDay.date,
                        true
                      )
                    : "No registration activity"}
                </p>
              </div>
            </div>

            {trends.totalRegistrations === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
                <Activity
                  className="size-9 text-muted-foreground"
                  aria-hidden="true"
                />

                <p className="font-medium">
                  No registrations in this period
                </p>

                <p className="max-w-sm text-sm text-muted-foreground">
                  Select another date range or
                  championship to review
                  registration activity.
                </p>
              </div>
            ) : (
              <div
                role="img"
                aria-label={`${granularity.toLowerCase()} registration trend chart showing ${trends.totalRegistrations} registrations`}
                className="h-72 min-w-0 w-full sm:h-80"
              >
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                  minWidth={0}
                >
                  <AreaChart
                    data={chartData}
                    margin={{
                      top: 10,
                      right: 12,
                      left: 0,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--border)"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      minTickGap={28}
                      tickMargin={10}
                      tick={{
                        fontSize: 11,
                        fill: "var(--muted-foreground)",
                      }}
                    />

                    <YAxis
                      allowDecimals={false}
                      domain={[0, "auto"]}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tick={{
                        fontSize: 11,
                        fill: "var(--muted-foreground)",
                      }}
                      tickFormatter={(value) =>
                        formatDashboardNumber(
                          Number(value)
                        )
                      }
                    />

                    <Tooltip
                      content={
                        <RegistrationTooltip />
                      }
                      cursor={{
                        stroke: "var(--border)",
                      }}
                    />

                    <Area
                      type="linear"
                      dataKey="registrations"
                      name="Registrations"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.12}
                      strokeWidth={2}
                      dot={
                        chartData.length === 1
                      }
                      activeDot={{
                        r: 4,
                      }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            <details className="rounded-lg border">
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
                View registration data
              </summary>

              <div className="max-h-64 overflow-auto border-t">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background">
                    <tr className="border-b">
                      <th className="px-4 py-2 text-left font-medium">
                        Period
                      </th>

                      <th className="px-4 py-2 text-right font-medium">
                        Registrations
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {trends.series.map(
                      (point) => (
                        <tr
                          key={point.startDate}
                          className="border-b last:border-0"
                        >
                          <td className="px-4 py-2">
                            {formatRegistrationDateRange(
                              point.startDate,
                              point.endDate
                            )}
                          </td>

                          <td className="px-4 py-2 text-right tabular-nums">
                            {formatDashboardNumber(
                              point.registrations
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </details>

            <div className="flex flex-col gap-2 border-t pt-4 text-xs text-muted-foreground">
              <p>
                Current period:{" "}
                {formatRegistrationDateRange(
                  trends.startDate,
                  trends.endDate
                )}
              </p>

              <p>
                Previous period:{" "}
                {formatRegistrationDateRange(
                  trends.previousStartDate,
                  trends.previousEndDate
                )}
                {" · "}
                {formatDashboardNumber(
                  trends.previousRegistrations
                )}{" "}
                registrations
              </p>

              <p>
                Dates use WAT. Today may be
                incomplete. Archived participants
                are excluded.
              </p>

              {granularity === "WEEKLY" && (
                <p>
                  Weekly values represent
                  consecutive seven-day periods.
                </p>
              )}

              <p>
                Updated{" "}
                {formatDashboardTimestamp(
                  trends.generatedAt
                )}{" "}
                WAT
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}