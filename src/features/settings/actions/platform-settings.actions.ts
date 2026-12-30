"use server";

import { revalidatePath } from "next/cache";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getGeneralPlatformSettings,
  updateGeneralPlatformSettings,
} from "../services/platform-settings.service";

import {
  PLATFORM_SETTINGS_ROUTES,
} from "../constants/platform-settings.constants";

import type {
  GeneralPlatformSettingsRecord,
  UpdateGeneralPlatformSettingsResult,
} from "../types/platform-settings.types";

export async function getGeneralPlatformSettingsAction():
  Promise<BulkActionResult<GeneralPlatformSettingsRecord>> {
  try {
    const data =
      await getGeneralPlatformSettings();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      GeneralPlatformSettingsRecord
    >(error);
  }
}

export async function updateGeneralPlatformSettingsAction(
  input: unknown
): Promise<BulkActionResult<UpdateGeneralPlatformSettingsResult>> {
  try {
    const data =
      await updateGeneralPlatformSettings(input);

    if (data.changed) {
      try {
        revalidatePath(
          PLATFORM_SETTINGS_ROUTES.ROOT
        );

        revalidatePath("/", "layout");
      } catch {
        console.error(
          "[NPCMS_SETTINGS] Settings saved, but cache revalidation failed."
        );
      }
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      UpdateGeneralPlatformSettingsResult
    >(error);
  }
}