import {
  generalPlatformSettingsSchema,
} from "../schemas/platform-settings.schema";

import {
  generalSettingsFormSchema,
} from "../schemas/general-settings-form.schema";

import {
  GENERAL_PLATFORM_SETTINGS_FIELD_LABELS,
  getChangedPlatformSettingsFields,
  normalizeOptionalSetting,
} from "./platform-settings.utils";

import type {
  GeneralPlatformSettings,
  GeneralPlatformSettingsRecord,
} from "../types/platform-settings.types";

import type {
  GeneralSettingsFormValues,
  GeneralSettingsChange,
  PendingGeneralSettingsUpdate,
  PlatformIdentity,
} from "../types/general-settings-form.types";

export function toGeneralSettingsFormValues(
  settings: GeneralPlatformSettings
): GeneralSettingsFormValues {
  return {
    platformName: settings.platformName,
    platformShortName: settings.platformShortName,
    organizationName: settings.organizationName,
    supportEmail: settings.supportEmail ?? "",
    supportPhone: settings.supportPhone ?? "",
    timezone: settings.timezone,
    locale: settings.locale,
  };
}

export function toGeneralPlatformSettings(
  values: GeneralSettingsFormValues
): GeneralPlatformSettings {
  const validated = generalSettingsFormSchema.parse(values);

  return generalPlatformSettingsSchema.parse({
    platformName: validated.platformName,
    platformShortName: validated.platformShortName,
    organizationName: validated.organizationName,

    supportEmail: normalizeOptionalSetting(
      validated.supportEmail
    ),

    supportPhone: normalizeOptionalSetting(
      validated.supportPhone
    ),

    timezone: validated.timezone,
    locale: validated.locale,
  });
}

export function getGeneralSettingsChanges(
  previous: GeneralPlatformSettings,
  current: GeneralPlatformSettings
): GeneralSettingsChange[] {
  return getChangedPlatformSettingsFields(
    previous,
    current
  ).map((field) => ({
    field,
    label: GENERAL_PLATFORM_SETTINGS_FIELD_LABELS[field],
    previousValue: previous[field],
    newValue: current[field],
  }));
}

export function prepareGeneralSettingsUpdate(
  record: GeneralPlatformSettingsRecord,
  values: GeneralSettingsFormValues,
  requestId: string
): PendingGeneralSettingsUpdate | null {
  const settings = toGeneralPlatformSettings(values);

  const changes = getGeneralSettingsChanges(
    record.settings,
    settings
  );

  if (changes.length === 0) {
    return null;
  }

  return {
    requestId,
    expectedVersion: record.version,
    settings,
    changes,
  };
}

export function formatGeneralSettingValue(
  value: string | null
): string {
  return value ?? "Not configured";
}

export function toPlatformIdentity(
  settings: GeneralPlatformSettings
): PlatformIdentity {
  return {
    name: settings.platformName,
    shortName: settings.platformShortName,
    organizationName: settings.organizationName,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
  };
}