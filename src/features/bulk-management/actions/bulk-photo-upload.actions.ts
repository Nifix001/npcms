"use server";

import {
  prepareBulkPhotoJob,
  reserveBulkPhotoItem,
  finalizeBulkPhotoItem,
  skipBulkPhotoItem,
  completeBulkPhotoJob,
} from "../services/bulk-photo-upload.service";

import {
  handleBulkActionError,
} from "../utils/bulk-management-error";

import type {
  BulkActionResult,
} from "../types/bulk-management.types";


async function executeAction<T>(
  operation: () => Promise<T>
): Promise<BulkActionResult<T>> {
  try {
    return {
      success: true,

      data: await operation(),
    };
  } catch (error) {
    return handleBulkActionError<T>(
      error
    );
  }
}


export async function prepareBulkPhotoJobAction(
  input: unknown
) {
  return executeAction(
    () => prepareBulkPhotoJob(input)
  );
}


export async function reserveBulkPhotoItemAction(
  input: unknown
) {
  return executeAction(
    () => reserveBulkPhotoItem(input)
  );
}


export async function finalizeBulkPhotoItemAction(
  input: unknown
) {
  return executeAction(
    () => finalizeBulkPhotoItem(input)
  );
}


export async function skipBulkPhotoItemAction(
  input: unknown
) {
  return executeAction(
    () => skipBulkPhotoItem(input)
  );
}


export async function completeBulkPhotoJobAction(
  input: unknown
) {
  return executeAction(
    () => completeBulkPhotoJob(input)
  );
}