import type {
  SettingsHistoryCategory,
  SettingsHistoryFilters,
} from "../types/settings-history.types";

export const SETTINGS_HISTORY_CATEGORY_LABELS:
  Record<SettingsHistoryCategory, string> = {
    GENERAL: "General settings",

    BRANDING: "Branding",

    BRANDING_ASSETS: "Official assets",

    ELIGIBILITY: "Participant eligibility",

    CHAMPIONSHIP: "Championship editions",

    PREFERENCES: "Personal preferences",
  };

export const SETTINGS_HISTORY_ACTION_LABELS:
  Record<string, string> = {
    PLATFORM_SETTINGS_UPDATED:
      "Platform settings updated",

    EDITION_ELIGIBILITY_UPDATED:
      "Eligibility configuration updated",

    CHAMPIONSHIP_EDITION_CREATED:
      "Championship edition created",

    CHAMPIONSHIP_EDITION_UPDATED:
      "Championship edition updated",

    ADMINISTRATOR_PREFERENCES_UPDATED:
      "Personal preferences updated",
  };

export const SETTINGS_HISTORY_FIELD_LABELS:
  Record<string, string> = {
    platformName: "Platform name",

    platformShortName: "Platform short name",

    organizationName: "Organization name",

    supportEmail: "Support email",

    supportPhone: "Support phone",

    timezone: "Timezone",

    locale: "Language",

    primaryColor: "Primary colour",

    secondaryColor: "Secondary colour",

    cardHeading: "ID card heading",

    cardFooter: "ID card footer",

    logoPath: "Official logo",

    registrationFormPath:
      "Registration form template",

    minimumAge: "Minimum participant age",

    maximumAge: "Maximum participant age",

    referenceDate: "Age reference date",

    theme: "Appearance",

    sidebarCollapsed: "Desktop sidebar collapsed",

    tablePageSize: "Default table page size",

    previousVersion: "Previous version",

    newVersion: "New version",
  };

export const DEFAULT_SETTINGS_HISTORY_FILTERS:
  SettingsHistoryFilters = {
    category: "ALL",

    page: 1,

    pageSize: 20,
  };