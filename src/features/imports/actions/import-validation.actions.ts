"use server";

import { handleBulkActionError } from "@/features/bulk-management/utils/bulk-management-error";
import type { BulkActionResult } from "@/features/bulk-management/types/bulk-management.types";

import { runImportValidation } from "../services/import-validation-run.service";
import type { ImportValidationRunResult } from "../types/import-validation-run.types";

export async function validateRegistrationImportAction(
  serializedInput: string
): Promise<BulkActionResult<ImportValidationRunResult>> {
  try {
    const data = await runImportValidation(serializedInput);
    return { success: true, data };
  } catch (error) {
    return handleBulkActionError<ImportValidationRunResult>(error);
  }
}
