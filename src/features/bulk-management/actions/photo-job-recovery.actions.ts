"use server";

import {
  getPhotoJobRecoveryDetails,
} from "../services/photo-job-recovery.service";

import type {
  PhotoJobRecoveryDetails,
} from "../services/photo-job-recovery.service";

import {
  handleBulkActionError,
} from "../utils/bulk-management-error";

import type {
  BulkActionResult,
} from "../types/bulk-management.types";

export async function getPhotoJobRecoveryDetailsAction(
  input: unknown
): Promise<
  BulkActionResult<PhotoJobRecoveryDetails>
> {
  try {
    return {
      success: true,

      data: await getPhotoJobRecoveryDetails(
        input
      ),
    };
  } catch (error) {
    return handleBulkActionError<
      PhotoJobRecoveryDetails
    >(error);
  }
}