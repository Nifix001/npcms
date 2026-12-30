"use server";

import {
  getSettingsChangeHistory,
} from "../services/settings-history.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  SettingsHistoryResponse,
} from "../types/settings-history.types";

export async function getSettingsChangeHistoryAction(
  input: unknown
): Promise<
  BulkActionResult<SettingsHistoryResponse>
> {
  try {
    return {
      success: true,

      data:
        await getSettingsChangeHistory(
          input
        ),
    };
  } catch (error) {
    return handleBulkActionError<
      SettingsHistoryResponse
    >(error);
  }
}