import { Suspense } from "react";

import Link from "next/link";

import {
  ArrowLeft,
} from "lucide-react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getChampionshipSettings,
} from "@/features/settings/services/championship-settings.service";

import {
  ChampionshipSettings,
} from "@/features/settings/components/championship-settings";

async function ChampionshipSettingsContent() {
  await requirePermission(
    PERMISSIONS.SETTINGS_VIEW
  );

  const settings =
    await getChampionshipSettings();

  return (
    <ChampionshipSettings
      initialSettings={settings}
    />
  );
}

function ChampionshipSettingsSkeleton() {
  return (
    <div
      aria-busy="true"
      className="animate-pulse space-y-5"
    >
      <div className="h-8 w-56 rounded bg-muted" />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 rounded-xl bg-muted" />
        <div className="h-28 rounded-xl bg-muted" />
      </div>

      <div className="h-32 rounded-xl bg-muted" />

      <div className="h-56 rounded-xl bg-muted" />
    </div>
  );
}

export default function ChampionshipSettingsPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/settings"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to platform settings
      </Link>

      <Suspense
        fallback={
          <ChampionshipSettingsSkeleton />
        }
      >
        <ChampionshipSettingsContent />
      </Suspense>
    </div>
  );
}