import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

import {
  getDashboardComplianceMetrics,
} from "../utils/dashboard-kpi.utils";

import {
  formatDashboardNumber,
  formatDashboardPercentage,
} from "../utils/dashboard-analytics.utils";

interface DashboardComplianceSummaryProps {
  analytics: DashboardAnalytics;
}

export function DashboardComplianceSummary({
  analytics,
}: DashboardComplianceSummaryProps) {
  const metrics =
    getDashboardComplianceMetrics(
      analytics
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Operational compliance
        </CardTitle>

        <CardDescription>
          Verification, biometric evidence,
          mandatory documents and ID card coverage.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-6 md:grid-cols-2">
        {metrics.map((metric) => (
          <div
            key={metric.id}
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">
                {metric.label}
              </span>

              <span className="text-sm font-semibold tabular-nums">
                {metric.percentage === null
                  ? "N/A"
                  : formatDashboardPercentage(
                      metric.percentage
                    )}
              </span>
            </div>

            <div
              role={
                metric.percentage === null
                  ? undefined
                  : "progressbar"
              }
              aria-label={metric.label}
              aria-valuemin={
                metric.percentage === null
                  ? undefined
                  : 0
              }
              aria-valuemax={
                metric.percentage === null
                  ? undefined
                  : 100
              }
              aria-valuenow={
                metric.percentage ?? undefined
              }
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width] duration-300 motion-reduce:transition-none dark:bg-emerald-500"
                style={{
                  width:
                    `${metric.percentage ?? 0}%`,
                }}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              {formatDashboardNumber(
                metric.completed
              )}{" "}
              of{" "}
              {formatDashboardNumber(
                metric.total
              )}
            </p>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {metric.description}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}