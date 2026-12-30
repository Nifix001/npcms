import type { Metadata } from "next";

import { Suspense } from "react";

import {
  DashboardOverview,
} from "@/features/dashboard/components/dashboard-overview";

import {
  DashboardAnalyticsContainer,
} from "@/features/dashboard/components/dashboard-analytics-container";

import {
  DashboardAnalyticsSkeleton,
} from "@/features/dashboard/components/dashboard-analytics-skeleton";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export const metadata: Metadata = {
  title: "Dashboard Overview",
};

async function DashboardContent() {
  await requirePermission(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const admin = await requireAdmin();

  return (
    <div className="space-y-6">
      <DashboardAnalyticsContainer
        key={[
          admin.id,
          admin.role,
          admin.stateUuid ?? "national",
        ].join(":")}

        administratorId={admin.id}

        administratorRole={admin.role}

        assignedStateId={
          admin.stateUuid ?? null
        }
      />

      <section
        aria-label="Legacy dashboard overview"
        className="space-y-4"
      >
        <p className="rounded-md border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-muted-foreground">
          The additional charts and activity
          sections below use their existing
          dashboard filters. They are not yet
          synchronized with the live analytics
          filters above.
        </p>

        <DashboardOverview />
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <DashboardAnalyticsSkeleton />
      }
    >
      <DashboardContent />
    </Suspense>
  );
}