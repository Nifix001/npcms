"use server";

import {
  getDashboardParticipation,
} from "../services/dashboard-participation.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  DashboardParticipation,
} from "../types/dashboard-participation.types";

export async function getDashboardParticipationAction(
  input: unknown
): Promise<
  BulkActionResult<DashboardParticipation>
> {
  try {
    const participation =
      await getDashboardParticipation(input);

    return {
      success: true,

      data: participation,
    };
  } catch (error) {
    return handleBulkActionError<
      DashboardParticipation
    >(error);
  }
}