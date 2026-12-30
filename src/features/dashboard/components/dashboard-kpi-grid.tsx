import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

import {
  getDashboardKpis,
} from "../utils/dashboard-kpi.utils";

import {
  DashboardKpiCard,
} from "./dashboard-kpi-card";

interface DashboardKpiGridProps {
  analytics: DashboardAnalytics;
}

export function DashboardKpiGrid({
  analytics,
}: DashboardKpiGridProps) {
  const metrics =
    getDashboardKpis(analytics);

  return (
    <section
      aria-label="Dashboard key performance indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {metrics.map((metric) => (
        <DashboardKpiCard
          key={metric.id}
          metric={metric}
        />
      ))}
    </section>
  );
}