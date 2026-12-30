import {
  GeneralSettingsForm,
} from "./general-settings-form";

import {
  PlatformSettingsOverview,
} from "./platform-settings-overview";

import type {
  GeneralPlatformSettingsRecord,
} from "../types/platform-settings.types";

interface GeneralPlatformSettingsProps {
  record: GeneralPlatformSettingsRecord;
}

export function GeneralPlatformSettings({
  record,
}: GeneralPlatformSettingsProps) {
  if (!record.canManage) {
    return (
      <PlatformSettingsOverview
        record={record}
      />
    );
  }

  return (
    <GeneralSettingsForm
      initialRecord={record}
    />
  );
}