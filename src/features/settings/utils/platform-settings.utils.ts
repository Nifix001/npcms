import type {

  GeneralPlatformSettings,

  GeneralPlatformSettingsField,

} from "../types/platform-settings.types";


export const GENERAL_PLATFORM_SETTINGS_FIELDS = [

  "platformName",

  "platformShortName",

  "organizationName",

  "supportEmail",

  "supportPhone",

  "timezone",

  "locale",

] as const satisfies readonly GeneralPlatformSettingsField[];


export const GENERAL_PLATFORM_SETTINGS_FIELD_LABELS:

  Record<GeneralPlatformSettingsField, string> = {

    platformName:
      "Platform name",

    platformShortName:
      "Platform abbreviation",

    organizationName:
      "Organization name",

    supportEmail:
      "Support email",

    supportPhone:
      "Support phone number",

    timezone:
      "Platform timezone",

    locale:
      "Platform locale",

  };


export function getChangedPlatformSettingsFields(

  previous: GeneralPlatformSettings,

  current: GeneralPlatformSettings

): GeneralPlatformSettingsField[] {

  return GENERAL_PLATFORM_SETTINGS_FIELDS.filter(

    (field) => previous[field] !== current[field]

  );

}


export function hasPlatformSettingsChanged(

  previous: GeneralPlatformSettings,

  current: GeneralPlatformSettings

): boolean {

  return getChangedPlatformSettingsFields(

    previous,

    current

  ).length > 0;

}


export function normalizeOptionalSetting(

  value: string | null | undefined

): string | null {

  const normalized = value?.trim();

  return normalized ? normalized : null;

}


export function normalizeGeneralPlatformSettings(

  settings: GeneralPlatformSettings

): GeneralPlatformSettings {

  return {

    platformName:
      settings.platformName.trim(),

    platformShortName:
      settings.platformShortName
        .trim()
        .toUpperCase(),

    organizationName:
      settings.organizationName.trim(),

    supportEmail:
      normalizeOptionalSetting(
        settings.supportEmail
      ),

    supportPhone:
      normalizeOptionalSetting(
        settings.supportPhone
      ),

    timezone:
      settings.timezone,

    locale:
      settings.locale,

  };

}


export function formatPlatformSettingsTimestamp(

  timestamp: string

): string {

  return new Intl.DateTimeFormat(

    "en-NG",

    {

      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",

    }

  ).format(
    new Date(timestamp)
  );

}