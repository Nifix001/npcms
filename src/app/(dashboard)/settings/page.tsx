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

  PlatformSettingsOverview,

} from "@/features/settings/components/platform-settings-overview";

const page = () => {
  async function GeneralPlatformSettingsContent() {

    await requirePermission(
      PERMISSIONS.SETTINGS_VIEW
    );

    const record =
      await getGeneralPlatformSettings();

    return (

      <PlatformSettingsOverview
        record={record}
      />

    );

  }


  function PlatformSettingsSkeleton() {

    return (

      <div

        className="animate-pulse space-y-5 rounded-xl border bg-card p-6"

        role="status"

        aria-label="Loading platform settings"

      >

        <div className="h-6 w-48 rounded bg-muted" />

        <div className="grid gap-4 md:grid-cols-2">

          {Array.from({ length: 6 }).map(

            (_, index) => (

              <div

                key={index}

                className="h-24 rounded-lg bg-muted"

              />

            )

          )}

        </div>

      </div>

    );

  }
  return (
    <Suspense fallback={<PlatformSettingsSkeleton />}>

      <GeneralPlatformSettingsContent />

    </Suspense>
  )
}

export default page