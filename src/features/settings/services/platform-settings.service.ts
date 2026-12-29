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

  PLATFORM_SETTINGS_MESSAGES,

} from "../constants/platform-settings.constants";

import {

  generalPlatformSettingsRecordSchema,

  updateGeneralPlatformSettingsSchema,

  updateGeneralPlatformSettingsResultSchema,

} from "../schemas/platform-settings.schema";

import type {

  GeneralPlatformSettingsRecord,

  UpdateGeneralPlatformSettingsResult,

} from "../types/platform-settings.types";


export async function getGeneralPlatformSettings():

  Promise<GeneralPlatformSettingsRecord> {

  await authorizeAction(
    PERMISSIONS.SETTINGS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(

    "get_general_platform_settings"

  );

  if (error) {

    if (error.code === "42501") {

      throw new BulkManagementError(

        PLATFORM_SETTINGS_MESSAGES.ACCESS_DENIED,

        "FORBIDDEN"

      );

    }

    handleDatabaseError(error);

  }

  const result =

    generalPlatformSettingsRecordSchema.safeParse(
      data
    );

  if (!result.success) {

    console.error(

      "[NPCMS_SETTINGS] Invalid settings response."

    );

    throw new BulkManagementError(

      PLATFORM_SETTINGS_MESSAGES.LOAD_FAILED,

      "INTERNAL_ERROR"

    );

  }

  return result.data;

}


export async function updateGeneralPlatformSettings(

  input: unknown

): Promise<UpdateGeneralPlatformSettingsResult> {

  const admin = await authorizeAction(

    PERMISSIONS.SETTINGS_UPDATE

  );

  // Platform-wide settings require SUPER_ADMIN,
  // regardless of broader application permissions.

  if (admin.role !== "SUPER_ADMIN") {

    throw new BulkManagementError(

      PLATFORM_SETTINGS_MESSAGES.UPDATE_DENIED,

      "FORBIDDEN"

    );

  }

  const request =

    updateGeneralPlatformSettingsSchema.parse(
      input
    );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(

    "update_general_platform_settings",

    {

      p_request_id:
        request.requestId,

      p_expected_version:
        request.expectedVersion,

      p_settings:
        { ...request.settings },

    }

  );

  if (error) {

    if (error.code === "55000") {

      throw new BulkManagementError(

        PLATFORM_SETTINGS_MESSAGES.VERSION_CONFLICT,

        "CONFLICT"

      );

    }

    if (error.code === "23505") {

      throw new BulkManagementError(

        PLATFORM_SETTINGS_MESSAGES.REQUEST_CONFLICT,

        "CONFLICT"

      );

    }

    if (error.code === "42501") {

      throw new BulkManagementError(

        PLATFORM_SETTINGS_MESSAGES.UPDATE_DENIED,

        "FORBIDDEN"

      );

    }

    if (error.code === "22023") {

      throw new BulkManagementError(

        PLATFORM_SETTINGS_MESSAGES.INVALID_SETTINGS,

        "VALIDATION_ERROR"

      );

    }

    handleDatabaseError(error);

  }

  const result =

    updateGeneralPlatformSettingsResultSchema.safeParse(
      data
    );

  if (!result.success) {

    console.error(

      "[NPCMS_SETTINGS] Invalid settings update response."

    );

    throw new BulkManagementError(

      PLATFORM_SETTINGS_MESSAGES.UPDATE_FAILED,

      "INTERNAL_ERROR"

    );

  }

  return result.data;

}