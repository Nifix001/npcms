"use server";

import {
  getExportRetryConfiguration,
} from "../services/export-retry.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  ExportRetryConfiguration,
} from "../services/export-retry.service";

export async function getExportRetryConfigurationAction(
  input: unknown
): Promise<
  BulkActionResult<ExportRetryConfiguration>
> {
  try {
    const data =
      await getExportRetryConfiguration(
        input
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      ExportRetryConfiguration
    >(error);
  }
}