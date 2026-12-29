import type {

  PLATFORM_SETTING_KEYS,

  PLATFORM_TIMEZONES,

  PLATFORM_LOCALES,

} from "../constants/platform-settings.constants";


export type PlatformSettingKey =

  (typeof PLATFORM_SETTING_KEYS)[
    keyof typeof PLATFORM_SETTING_KEYS
  ];


export type PlatformTimezone =

  (typeof PLATFORM_TIMEZONES)[number];


export type PlatformLocale =

  (typeof PLATFORM_LOCALES)[number];


export interface GeneralPlatformSettings {

  platformName: string;

  platformShortName: string;

  organizationName: string;

  supportEmail: string | null;

  supportPhone: string | null;

  timezone: PlatformTimezone;

  locale: PlatformLocale;

}


export interface GeneralPlatformSettingsRecord {

  key: "general";

  settings: GeneralPlatformSettings;

  version: number;

  updatedAt: string;

  canManage: boolean;

}


export interface UpdateGeneralPlatformSettingsInput {

  requestId: string;

  expectedVersion: number;

  settings: GeneralPlatformSettings;

}


export interface UpdateGeneralPlatformSettingsResult

  extends GeneralPlatformSettingsRecord {

  changed: boolean;

  reused: boolean;

  appliedVersion: number;

  historyId: string | null;

}


export type GeneralPlatformSettingsField =

  keyof GeneralPlatformSettings;