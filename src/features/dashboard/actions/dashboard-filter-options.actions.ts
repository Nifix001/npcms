"use server";

import {
  getDashboardFilterOptions,
} from "../services/dashboard-filter-options.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  DashboardFilterOptions,
} from "../types/dashboard-filter-options.types";

export async function getDashboardFilterOptionsAction():
  Promise<BulkActionResult<DashboardFilterOptions>> {
  try {
    const options =
      await getDashboardFilterOptions();

    return {
      success: true,
      data: options,
    };
  } catch (error) {
    return handleBulkActionError<
      DashboardFilterOptions
    >(error);
  }
}