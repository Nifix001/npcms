"use client";

import {
  useOptionalAdministratorPreferences,
} from "../providers/administrator-preferences-provider";

import {
  DEFAULT_ADMINISTRATOR_PREFERENCES,
  type AdministratorPageSize,
} from "../types/administrator-preferences.types";

export function usePreferredPageSize(
  fallback: AdministratorPageSize =
    DEFAULT_ADMINISTRATOR_PREFERENCES.tablePageSize
): AdministratorPageSize {
  const preferences =
    useOptionalAdministratorPreferences();

  return (
    preferences?.record.tablePageSize ??
    fallback
  );
}