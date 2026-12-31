import { Suspense } from "react";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  DashboardAnalyticsContainer,
} from "@/features/dashboard/components/dashboard-analytics-container";

import {
  DashboardAnalyticsSkeleton,
} from "@/features/dashboard/components/dashboard-analytics-skeleton";

import {
  DashboardQuickActions,
} from "@/features/dashboard/components/dashboard-quick-actions";

async function DashboardContent() {
  const admin = await requireAdmin();

  await requirePermission(
    PERMISSIONS.DASHBOARD_VIEW
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>

        <p className="text-sm text-muted-foreground">
          Welcome back, {admin.fullName}.
          Monitor championship registrations,
          compliance and operational performance.
        </p>
      </div>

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

      <DashboardQuickActions
        administratorRole={admin.role}
      />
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