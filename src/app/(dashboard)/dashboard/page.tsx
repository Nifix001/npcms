
import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

export const metadata: Metadata = {
  title: "Dashboard Overview",
};

export default function DashboardPage() {
  return <Suspense fallback={<div className="p-6">Loading dashboard...</div>}>
    <DashboardOverview />
  </Suspense>
}
