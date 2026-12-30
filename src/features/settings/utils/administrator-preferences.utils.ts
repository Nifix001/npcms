import {
  DEFAULT_ADMINISTRATOR_PREFERENCES,
  type AdministratorPreferences,
  type AdministratorPreferencesRecord,
  type UpdateAdministratorPreferencesInput,
} from "../types/administrator-preferences.types";

export function toAdministratorPreferences(
  record: AdministratorPreferencesRecord
): AdministratorPreferences {
  return {
    theme: record.theme,

    sidebarCollapsed:
      record.sidebarCollapsed,

    tablePageSize:
      record.tablePageSize,
  };
}

export function hasPreferenceChanges(
  current: AdministratorPreferences,
  next: AdministratorPreferences
): boolean {
  return (
    current.theme !== next.theme ||
    current.sidebarCollapsed !==
      next.sidebarCollapsed ||
    current.tablePageSize !==
      next.tablePageSize
  );
}

export function getDefaultPreferences():
  AdministratorPreferences {
  return {
    ...DEFAULT_ADMINISTRATOR_PREFERENCES,
  };
}

export function preparePreferenceUpdate(
  current: AdministratorPreferencesRecord,
  next: AdministratorPreferences,
  requestId: string
): UpdateAdministratorPreferencesInput {
  return {
    requestId,

    expectedVersion: current.version,

    theme: next.theme,

    sidebarCollapsed:
      next.sidebarCollapsed,

    tablePageSize:
      next.tablePageSize,
  };
}

export function formatPreferenceTimestamp(
  value: string | null
): string {
  if (!value) {
    return "Using default preferences";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  }).format(new Date(value));
}