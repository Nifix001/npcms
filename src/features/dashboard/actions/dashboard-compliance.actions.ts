"use server";

import {
  getDashboardCompliance,
} from "../services/dashboard-compliance.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  DashboardCompliance,
} from "../types/dashboard-compliance.types";

export async function getDashboardComplianceAction(
  input: unknown
): Promise<
  BulkActionResult<DashboardCompliance>
> {
  try {
    const compliance =
      await getDashboardCompliance(
        input
      );

    return {
      success: true,

      data: compliance,
    };
  } catch (error) {
    return handleBulkActionError<
      DashboardCompliance
    >(error);
  }
}