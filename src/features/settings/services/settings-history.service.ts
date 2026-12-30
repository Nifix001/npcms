import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  settingsHistoryFiltersSchema,
  settingsHistoryResponseSchema,
} from "../schemas/settings-history.schema";

import type {
  SettingsHistoryResponse,
} from "../types/settings-history.types";

export async function getSettingsChangeHistory(
  input: unknown
): Promise<SettingsHistoryResponse> {
  const admin = await authorizeAction(
    PERMISSIONS.SETTINGS_VIEW
  );

  const filters =
    settingsHistoryFiltersSchema.parse(
      input
    );

  const canViewGlobalHistory =
    admin.role === "SUPER_ADMIN";

  if (
    !canViewGlobalHistory &&
    filters.category !== "ALL" &&
    filters.category !== "PREFERENCES"
  ) {
    throw new BulkManagementError(
      "You cannot access global settings history.",
      "FORBIDDEN"
    );
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_settings_change_history",
      {
        p_category: filters.category,

        p_page: filters.page,

        p_page_size: filters.pageSize,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    settingsHistoryResponseSchema.parse(
      data
    );

  if (
    !canViewGlobalHistory &&
    result.canViewGlobalHistory
  ) {
    throw new BulkManagementError(
      "Settings history authorization mismatch.",
      "FORBIDDEN"
    );
  }

  for (const record of result.records) {
    if (
      record.category === "PREFERENCES" &&
      record.actorId !== admin.id
    ) {
      throw new BulkManagementError(
        "Personal history authorization mismatch.",
        "FORBIDDEN"
      );
    }

    if (
      !canViewGlobalHistory &&
      record.category !== "PREFERENCES"
    ) {
      throw new BulkManagementError(
        "Global history authorization mismatch.",
        "FORBIDDEN"
      );
    }
  }

  return result;
}