export const SETTINGS_HISTORY_CATEGORIES = [
  "GENERAL",
  "BRANDING",
  "BRANDING_ASSETS",
  "ELIGIBILITY",
  "CHAMPIONSHIP",
  "PREFERENCES",
] as const;

export type SettingsHistoryCategory =
  (typeof SETTINGS_HISTORY_CATEGORIES)[number];

export type SettingsHistoryFilterCategory =
  | "ALL"
  | SettingsHistoryCategory;

export type SettingsHistorySource =
  | "FULL_HISTORY"
  | "AUDIT_EVENT";

export type SettingsHistoryPageSize =
  | 10
  | 20
  | 50
  | 100;

export type SettingsHistoryValue =
  Record<string, unknown>;

export interface SettingsHistoryRecord {
  id: string;

  category: SettingsHistoryCategory;

  action: string;

  actorId: string | null;

  editionId: string | null;

  previousVersion: number | null;

  newVersion: number | null;

  previousValue: SettingsHistoryValue | null;

  newValue: SettingsHistoryValue | null;

  changedFields: string[];

  changedAt: string;

  source: SettingsHistorySource;
}

export interface SettingsHistoryFilters {
  category: SettingsHistoryFilterCategory;

  page: number;

  pageSize: SettingsHistoryPageSize;
}

export interface SettingsHistoryResponse {
  canViewGlobalHistory: boolean;

  page: number;

  pageSize: SettingsHistoryPageSize;

  total: number;

  records: SettingsHistoryRecord[];
}

export interface SettingsHistoryDifference {
  field: string;

  label: string;

  previousValue: unknown;

  newValue: unknown;
}