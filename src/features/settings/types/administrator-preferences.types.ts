export const ADMINISTRATOR_THEMES = [
  "light",
  "dark",
  "system",
] as const;

export const ADMINISTRATOR_PAGE_SIZES = [
  10,
  20,
  50,
  100,
] as const;

export type AdministratorTheme =
  (typeof ADMINISTRATOR_THEMES)[number];

export type AdministratorPageSize =
  (typeof ADMINISTRATOR_PAGE_SIZES)[number];

export interface AdministratorPreferences {
  theme: AdministratorTheme;
  sidebarCollapsed: boolean;
  tablePageSize: AdministratorPageSize;
}

export interface AdministratorPreferencesRecord
  extends AdministratorPreferences {
  userId: string;
  version: number;
  updatedAt: string | null;
}

export interface UpdateAdministratorPreferencesInput
  extends AdministratorPreferences {
  requestId: string;
  expectedVersion: number;
}

export const DEFAULT_ADMINISTRATOR_PREFERENCES:
  AdministratorPreferences = {
    theme: "system",
    sidebarCollapsed: false,
    tablePageSize: 20,
  };