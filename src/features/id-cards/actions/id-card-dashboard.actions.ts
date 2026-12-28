"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getIdCardDashboard,
  getIdCardDashboardOptions,
} from "../services/id-card-dashboard.service";

import type {
  IdCardDashboardResult,
  IdCardDashboardOptions,
} from "../types/id-card-dashboard.types";

export async function getIdCardDashboardAction(
  input: unknown
): Promise<
  BulkActionResult<IdCardDashboardResult>
> {
  try {
    const data =
      await getIdCardDashboard(
        input
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardDashboardResult
    >(error);
  }
}

export async function getIdCardDashboardOptionsAction():
  Promise<
    BulkActionResult<IdCardDashboardOptions>
  > {

  try {
    const data =
      await getIdCardDashboardOptions();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardDashboardOptions
    >(error);
  }
}