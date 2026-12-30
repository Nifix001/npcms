"use server";

import {
  getDashboardOperations,
} from "../services/dashboard-operations.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  DashboardOperations,
} from "../types/dashboard-operations.types";

export async function getDashboardOperationsAction(
  input: unknown
): Promise<
  BulkActionResult<DashboardOperations>
> {
  try {
    const operations =
      await getDashboardOperations(
        input
      );

    return {
      success: true,

      data: operations,
    };
  } catch (error) {
    return handleBulkActionError<
      DashboardOperations
    >(error);
  }
}