
"use server";

import {
  createImportJob,
  listImportJobs,
  getImportJob,
  getImportJobProgress,
  cancelImportJob,
} from "../services/import-job.service";

import {
  handleBulkActionError,
} from "../utils/bulk-management-error";

import type {
  BulkActionResult,
  ImportJob,
  ImportJobProgress,
  PaginatedResult,
} from "../types/bulk-management.types";

export async function createImportJobAction(
  input: unknown
): Promise<BulkActionResult<ImportJob>> {
  try {
    const data = await createImportJob(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function listImportJobsAction(
  input: unknown = {}
): Promise<
  BulkActionResult<PaginatedResult<ImportJob>>
> {
  try {
    const data = await listImportJobs(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function getImportJobAction(
  jobId: unknown
): Promise<BulkActionResult<ImportJob>> {
  try {
    const data = await getImportJob(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function getImportJobProgressAction(
  jobId: unknown
): Promise<BulkActionResult<ImportJobProgress>> {
  try {
    const data = await getImportJobProgress(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function cancelImportJobAction(
  jobId: unknown
): Promise<BulkActionResult<ImportJob>> {
  try {
    const data = await cancelImportJob(jobId);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}
