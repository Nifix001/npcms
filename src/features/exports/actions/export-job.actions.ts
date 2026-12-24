"use server";

import {
  createExportJob,
  listExportJobs,
  cancelExportJob,
} from "../services/export-job.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";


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


export async function createExportJobAction(
  input: unknown
) {
  return executeAction(
    () => createExportJob(input)
  );
}


export async function listExportJobsAction(
  input: unknown = {}
) {
  return executeAction(
    () => listExportJobs(input)
  );
}


export async function cancelExportJobAction(
  input: unknown
) {
  return executeAction(
    () => cancelExportJob(input)
  );
}