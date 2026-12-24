"use server";

import {
  getExportConfigurationOptions,
  getExportDependentOptions,
  validateExportConfiguration,
} from "../services/export-configuration.service";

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


export async function getExportConfigurationOptionsAction() {
  return executeAction(
    getExportConfigurationOptions
  );
}


export async function getExportDependentOptionsAction(
  input: unknown
) {
  return executeAction(
    () =>
      getExportDependentOptions(
        input
      )
  );
}


export async function validateExportConfigurationAction(
  input: unknown
) {
  return executeAction(
    () =>
      validateExportConfiguration(
        input
      )
  );
}