import type { ReactNode } from "react";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminProvider } from "@/providers/admin-provider";
import { QueryProvider } from "@/providers/query-provider";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  getPlatformIdentity,
} from "@/features/settings/services/platform-identity.service";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const admin = await requireAdmin();

  const identity = await getPlatformIdentity();

  return (
    <AdminProvider admin={admin}>
      <QueryProvider key={admin.id}>
        <DashboardShell
          admin={admin}
          identity={identity}
        >
          {children}
        </DashboardShell>
      </QueryProvider>
    </AdminProvider>
  );
}