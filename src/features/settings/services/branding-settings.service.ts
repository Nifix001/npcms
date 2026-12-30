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
  brandingSettingsRecordSchema,
  updateBrandingSettingsSchema,
} from "../schemas/branding-settings.schema";

import type {
  BrandingSettingsRecord,
} from "../types/branding-settings.types";

export const getBrandingSettings = cache(
  async (): Promise<BrandingSettingsRecord> => {
    await authorizeAction(
      PERMISSIONS.SETTINGS_VIEW
    );

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "get_branding_settings"
    );

    if (error) {
      handleDatabaseError(error);
    }

    return brandingSettingsRecordSchema.parse(
      data
    );
  }
);

export async function updateBrandingSettings(
  input: unknown
): Promise<BrandingSettingsRecord> {
  const admin = await authorizeAction(
    PERMISSIONS.SETTINGS_UPDATE
  );

  if (admin.role !== "SUPER_ADMIN") {
    throw new BulkManagementError(
      "Only super administrators can update branding.",
      "FORBIDDEN"
    );
  }

  const request =
    updateBrandingSettingsSchema.parse(input);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "update_branding_settings",
    {
      p_request_id: request.requestId,

      p_expected_version:
        request.expectedVersion,

      p_settings: {
        ...request.settings,
      },
    }
  );

  if (error) {
    if (error.code === "55000") {
      throw new BulkManagementError(
        "Branding settings have changed. Refresh before saving.",
        "CONFLICT"
      );
    }

    handleDatabaseError(error);
  }

  return brandingSettingsRecordSchema.parse(
    data
  );
}