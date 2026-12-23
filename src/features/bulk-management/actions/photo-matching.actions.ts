"use server";

import {
  getPhotoMatchingContext,
} from "../services/photo-matching.service";

import {
  handleBulkActionError,
} from "../utils/bulk-management-error";

import type {
  BulkActionResult,
} from "../types/bulk-management.types";

import type {
  PhotoMatchingContextData,
  PhotoMatchingContextInput,
} from "../types/photo-matching.types";

export async function getPhotoMatchingContextAction(
  input: PhotoMatchingContextInput
): Promise<
  BulkActionResult<PhotoMatchingContextData>
> {
  try {
    const data =
      await getPhotoMatchingContext(input);

    return {
      success: true,

      data,
    };
  } catch (error) {
    return handleBulkActionError<
      PhotoMatchingContextData
    >(error);
  }
}