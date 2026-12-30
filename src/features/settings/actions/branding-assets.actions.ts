"use server";

import { revalidatePath } from "next/cache";

import {
  getBrandingAssets,
  uploadBrandingAsset,
} from "../services/branding-assets.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  BrandingAssetsRecord,
} from "../types/branding-assets.types";

export async function getBrandingAssetsAction():
  Promise<BulkActionResult<BrandingAssetsRecord>> {
  try {
    return {
      success: true,
      data: await getBrandingAssets(),
    };
  } catch (error) {
    return handleBulkActionError<
      BrandingAssetsRecord
    >(error);
  }
}

export async function uploadBrandingAssetAction(
  formData: FormData
): Promise<BulkActionResult<BrandingAssetsRecord>> {
  try {
    const data = await uploadBrandingAsset({
      requestId: formData.get("requestId"),

      expectedVersion: Number(
        formData.get("expectedVersion")
      ),

      assetType: formData.get("assetType"),

      file: formData.get("file"),
    });

    try {
      revalidatePath("/", "layout");
      revalidatePath("/settings");
      revalidatePath("/id-cards");
    } catch {
      console.error(
        "[NPCMS_SETTINGS] Asset revalidation failed."
      );
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      BrandingAssetsRecord
    >(error);
  }
}