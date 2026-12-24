"use server";

import {
  recordPhotoRecoveryAttempt,
  createPhotoRetryJob,
  abandonPhotoReservation,
  cleanupFailedPhotoReservation,
  getImportJobRowDetails,
} from "../services/bulk-recovery.service";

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


export async function recordPhotoRecoveryAttemptAction(
  input: unknown
) {
  return executeAction(
    () => recordPhotoRecoveryAttempt(input)
  );
}


export async function createPhotoRetryJobAction(
  input: unknown
) {
  return executeAction(
    () => createPhotoRetryJob(input)
  );
}


export async function abandonPhotoReservationAction(
  input: unknown
) {
  return executeAction(
    () => abandonPhotoReservation(input)
  );
}


export async function cleanupFailedPhotoReservationAction(
  input: unknown
) {
  return executeAction(
    () => cleanupFailedPhotoReservation(input)
  );
}


export async function getImportJobRowDetailsAction(
  input: unknown
) {
  return executeAction(
    () => getImportJobRowDetails(input)
  );
}