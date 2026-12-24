"use server";

import {
  getExportOverview,
} from "../services/export-overview.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  ExportOverview,
} from "../types/export-overview.types";

export async function getExportOverviewAction():
  Promise<BulkActionResult<ExportOverview>> {
  try {
    const data = await getExportOverview();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<ExportOverview>(
      error
    );
  }
}