import "server-only";

import { cache } from "react";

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
  administratorPreferencesRecordSchema,
  updateAdministratorPreferencesSchema,
} from "../schemas/administrator-preferences.schema";

import type {
  AdministratorPreferencesRecord,
} from "../types/administrator-preferences.types";

export const getAdministratorPreferences = cache(
  async (): Promise<AdministratorPreferencesRecord> => {
    const admin = await authorizeAction(
      PERMISSIONS.PROFILE_VIEW
    );

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "get_my_administrator_preferences"
    );

    if (error) {
      handleDatabaseError(error);
    }

    const record =
      administratorPreferencesRecordSchema.parse(
        data
      );

    if (record.userId !== admin.id) {
      throw new BulkManagementError(
        "Administrator preference identity mismatch.",
        "FORBIDDEN"
      );
    }

    return record;
  }
);

export async function updateAdministratorPreferences(
  input: unknown
): Promise<AdministratorPreferencesRecord> {
  const admin = await authorizeAction(
    PERMISSIONS.PROFILE_UPDATE
  );

  const values =
    updateAdministratorPreferencesSchema.parse(
      input
    );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "update_my_administrator_preferences",
    {
      p_request_id: values.requestId,

      p_expected_version:
        values.expectedVersion,

      p_theme: values.theme,

      p_sidebar_collapsed:
        values.sidebarCollapsed,

      p_table_page_size:
        values.tablePageSize,
    }
  );

  if (error) {
    if (error.code === "55000") {
      throw new BulkManagementError(
        "Your preferences have changed on another session. Refresh and try again.",
        "CONFLICT"
      );
    }

    handleDatabaseError(error);
  }

  const record =
    administratorPreferencesRecordSchema.parse(
      data
    );

  if (record.userId !== admin.id) {
    throw new BulkManagementError(
      "Administrator preference identity mismatch.",
      "FORBIDDEN"
    );
  }

  return record;
}