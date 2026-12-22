"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  executeBulkRegistration,
} from "../services/bulk-registration.service";

import type {
  BulkRegistrationResult,
} from "../types/bulk-registration.types";

export async function executeBulkRegistrationAction(
  serializedInput: string
): Promise<
  BulkActionResult<BulkRegistrationResult>
> {
  try {
    const data =
      await executeBulkRegistration(
        serializedInput
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      BulkRegistrationResult
    >(error);
  }
}