"use server";

import {
  getTemplateReferenceData,
} from "../services/template-reference.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  TemplateReferenceData,
} from "../types/registration-template.types";

export async function getTemplateReferenceDataAction(
  input: unknown
): Promise<BulkActionResult<TemplateReferenceData>> {
  try {
    const data = await getTemplateReferenceData(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<TemplateReferenceData>(
      error
    );
  }
}
