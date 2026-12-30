import type {
  GeneralPlatformSettings,
  GeneralPlatformSettingsField,
} from "./platform-settings.types";

export interface GeneralSettingsFormValues {
  platformName: string;
  platformShortName: string;
  organizationName: string;
  supportEmail: string;
  supportPhone: string;
  timezone: "Africa/Lagos";
  locale: "en-NG";
}

export interface GeneralSettingsChange {
  field: GeneralPlatformSettingsField;
  label: string;
  previousValue: string | null;
  newValue: string | null;
}

export interface PendingGeneralSettingsUpdate {
  requestId: string;
  expectedVersion: number;
  settings: GeneralPlatformSettings;
  changes: GeneralSettingsChange[];
}

export interface PlatformIdentity {
  name: string;
  shortName: string;
  organizationName: string;
  supportEmail: string | null;
  supportPhone: string | null;
  championshipYear?: number | null;
  primaryColor?: string;
  secondaryColor?: string;
  logoUrl?: string | null;
}