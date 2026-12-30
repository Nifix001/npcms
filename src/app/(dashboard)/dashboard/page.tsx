import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

import { LiveDashboardAnalytics } from "@/features/dashboard/components/live-dashboard-analytics";

import { DashboardAnalyticsSkeleton } from "@/features/dashboard/components/dashboard-analytics-skeleton";

import { requireAdmin } from "@/features/auth/services/auth.service";

import { requirePermission } from "@/features/authorization/services/authorization.service";

import { PERMISSIONS } from "@/features/authorization/constants/permissions";

export const metadata: Metadata = {
  title: "Dashboard Overview",
};

async function DashboardContent() {
  await requirePermission(PERMISSIONS.DASHBOARD_VIEW);

  const admin = await requireAdmin();

  return (
    <div className="space-y-6">
      <LiveDashboardAnalytics
        administratorId={admin.id}
        administratorRole={admin.role}
        assignedStateId={admin.stateUuid ?? null}
      />

      <DashboardOverview />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardAnalyticsSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}