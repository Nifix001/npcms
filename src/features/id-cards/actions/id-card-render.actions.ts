"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getIdCardRenderData,
} from "../services/id-card-render.service";

import type {
  IdCardRenderData,
} from "../types/id-card-render.types";

export async function getIdCardRenderDataAction(
  input: unknown
): Promise<BulkActionResult<IdCardRenderData>> {
  try {
    const data =
      await getIdCardRenderData(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardRenderData
    >(error);
  }
}