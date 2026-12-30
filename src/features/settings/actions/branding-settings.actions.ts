"use server";

import { revalidatePath } from "next/cache";

import {
  getBrandingSettings,
  updateBrandingSettings,
} from "../services/branding-settings.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  BrandingSettingsRecord,
} from "../types/branding-settings.types";

export async function getBrandingSettingsAction():
  Promise<BulkActionResult<BrandingSettingsRecord>> {
  try {
    const data = await getBrandingSettings();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      BrandingSettingsRecord
    >(error);
  }
}

export async function updateBrandingSettingsAction(
  input: unknown
): Promise<BulkActionResult<BrandingSettingsRecord>> {
  try {
    const data =
      await updateBrandingSettings(input);

    try {
      revalidatePath("/settings");
      revalidatePath("/id-cards");
      revalidatePath("/", "layout");
    } catch {
      console.error(
        "[NPCMS_SETTINGS] Branding revalidation failed."
      );
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      BrandingSettingsRecord
    >(error);
  }
}