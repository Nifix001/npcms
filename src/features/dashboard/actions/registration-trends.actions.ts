"use server";

import {
  getRegistrationTrends,
} from "../services/registration-trends.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  RegistrationTrends,
} from "../types/registration-trends.types";

export async function getRegistrationTrendsAction(
  input: unknown
): Promise<
  BulkActionResult<RegistrationTrends>
> {
  try {
    const trends =
      await getRegistrationTrends(
        input
      );

    return {
      success: true,

      data: trends,
    };
  } catch (error) {
    return handleBulkActionError<
      RegistrationTrends
    >(error);
  }
}