import { Suspense } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getGeneralPlatformSettings,
} from "@/features/settings/services/platform-settings.service";

import {
  GeneralPlatformSettings,
} from "@/features/settings/components/general-platform-settings";

import {
  ChampionshipSettingsLink,
} from "@/features/settings/components/championship-settings-link";

import {
  EligibilitySettings,
} from "@/features/settings/components/eligibility-settings";

import {
  getEditionEligibilitySettings,
} from "@/features/settings/services/eligibility-settings.service";

import {
  getBrandingSettings,
} from "@/features/settings/services/branding-settings.service";

import {
  BrandingSettings,
} from "@/features/settings/components/branding-settings";

import {
  getBrandingAssets,
} from "@/features/settings/services/branding-assets.service";

import {
  BrandingAssets,
} from "@/features/settings/components/branding-assets";

import {
  AdministratorPreferences,
} from "@/features/settings/components/administrator-preferences";

async function SettingsContent() {
  await requirePermission(
    PERMISSIONS.SETTINGS_VIEW
  );

  const [
    record,
    eligibilitySettings,
    brandingSettings,
    brandingAssets,
  ] = await Promise.all([
    getGeneralPlatformSettings(),
    getEditionEligibilitySettings(),
    getBrandingSettings(),
    getBrandingAssets(),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Settings
        </h1>

        <p className="text-sm text-muted-foreground">
          Manage platform configuration and
          administrator preferences.
        </p>
      </div>

      <GeneralPlatformSettings
        record={record}
      />

      <ChampionshipSettingsLink />

      <EligibilitySettings
        record={eligibilitySettings}
      />

      <BrandingSettings
        key={brandingSettings.version}
        record={brandingSettings}
      />

      <BrandingAssets
        key={brandingAssets.version}
        record={brandingAssets}
      />

      <AdministratorPreferences />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div
      className="animate-pulse space-y-6"
      role="status"
      aria-label="Loading settings"
    >
      <div className="space-y-2">
        <div className="h-8 w-40 rounded bg-muted" />
        <div className="h-4 w-64 rounded bg-muted" />
      </div>

      <div className="space-y-5 rounded-xl border p-6">
        <div className="h-6 w-48 rounded bg-muted" />

        {Array.from({ length: 5 }).map(
          (_, index) => (
            <div
              key={index}
              className="h-16 rounded-lg bg-muted"
            />
          )
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}