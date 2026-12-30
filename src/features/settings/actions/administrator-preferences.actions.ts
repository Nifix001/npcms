"use server";

import {
  getAdministratorPreferences,
  updateAdministratorPreferences,
} from "../services/administrator-preferences.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  AdministratorPreferencesRecord,
} from "../types/administrator-preferences.types";

export async function getAdministratorPreferencesAction():
  Promise<
    BulkActionResult<AdministratorPreferencesRecord>
  > {
  try {
    return {
      success: true,

      data:
        await getAdministratorPreferences(),
    };
  } catch (error) {
    return handleBulkActionError<
      AdministratorPreferencesRecord
    >(error);
  }
}

export async function updateAdministratorPreferencesAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorPreferencesRecord>
> {
  try {
    return {
      success: true,

      data:
        await updateAdministratorPreferences(
          input
        ),
    };
  } catch (error) {
    return handleBulkActionError<
      AdministratorPreferencesRecord
    >(error);
  }
}