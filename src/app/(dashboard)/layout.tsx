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

import {
  getAdministratorPreferences,
} from "@/features/settings/services/administrator-preferences.service";

import {
  AdministratorPreferencesProvider,
} from "@/features/settings/providers/administrator-preferences-provider";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const admin = await requireAdmin();

  const preferences =
  await getAdministratorPreferences();

  const identity = await getPlatformIdentity();

  return (
   <AdminProvider admin={admin}>
  <QueryProvider key={admin.id}>
    <AdministratorPreferencesProvider
      key={admin.id}
      initialRecord={preferences}
    >
      <DashboardShell
        admin={admin}
        identity={identity}
      >
        {children}
      </DashboardShell>
    </AdministratorPreferencesProvider>
  </QueryProvider>
</AdminProvider>
  );
}