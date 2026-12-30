import { Suspense } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  SettingsHistory,
} from "@/features/settings/components/settings-history";

async function SettingsHistoryContent() {
  await requirePermission(
    PERMISSIONS.SETTINGS_VIEW
  );

  const admin = await requireAdmin();

  return (
    <SettingsHistory
      key={admin.id}
      administratorId={admin.id}
      canViewGlobalHistory={
        admin.role === "SUPER_ADMIN"
      }
    />
  );
}

export default function SettingsHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-64 animate-pulse rounded bg-muted" />

          <div className="h-24 animate-pulse rounded-xl bg-muted" />

          <div className="h-80 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <SettingsHistoryContent />
    </Suspense>
  );
}