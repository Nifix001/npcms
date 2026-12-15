
"use server";

import {
  createPhotoUploadJob,
  listPhotoUploadJobs,
  getPhotoUploadJob,
  getPhotoUploadJobProgress,
  cancelPhotoUploadJob,
} from "../services/photo-upload-job.service";

import {
  handleBulkActionError,
} from "../utils/bulk-management-error";

import type {
  BulkActionResult,
  PhotoUploadJob,
  PhotoUploadJobProgress,
  PaginatedResult,
} from "../types/bulk-management.types";

export async function createPhotoUploadJobAction(
  input: unknown
): Promise<BulkActionResult<PhotoUploadJob>> {
  try {
    const data = await createPhotoUploadJob(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function listPhotoUploadJobsAction(
  input: unknown = {}
): Promise<
  BulkActionResult<PaginatedResult<PhotoUploadJob>>
> {
  try {
    const data = await listPhotoUploadJobs(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function getPhotoUploadJobAction(
  jobId: unknown
): Promise<BulkActionResult<PhotoUploadJob>> {
  try {
    const data = await getPhotoUploadJob(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function getPhotoUploadJobProgressAction(
  jobId: unknown
): Promise<
  BulkActionResult<PhotoUploadJobProgress>
> {
  try {
    const data =
      await getPhotoUploadJobProgress(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function cancelPhotoUploadJobAction(
  jobId: unknown
): Promise<BulkActionResult<PhotoUploadJob>> {
  try {
    const data = await cancelPhotoUploadJob(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}
