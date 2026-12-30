"use server";

import {
  getDashboardAnalytics,
} from "../services/dashboard-analytics.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

export async function getDashboardAnalyticsAction(
  input: unknown
): Promise<
  BulkActionResult<DashboardAnalytics>
> {
  try {
    const analytics =
      await getDashboardAnalytics(
        input
      );

    return {
      success: true,

      data: analytics,
    };
  } catch (error) {
    return handleBulkActionError<
      DashboardAnalytics
    >(error);
  }
}