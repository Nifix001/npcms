"use server";

import {
  getSecureExportDownload,
} from "../services/secure-export-download.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  SecureExportDownload,
} from "../types/secure-export.types";

export async function getSecureExportDownloadAction(
  input: unknown
): Promise<BulkActionResult<SecureExportDownload>> {
  try {
    const data =
      await getSecureExportDownload(
        input
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      SecureExportDownload
    >(error);
  }
}