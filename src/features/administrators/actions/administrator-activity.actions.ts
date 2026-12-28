"use server";

import {
  getAdministratorActivity,
} from "../services/administrator-activity.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  AdministratorActivityResult,
} from "../types/administrator-activity.types";


export async function getAdministratorActivityAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorActivityResult>
> {

  try {

    const data =
      await getAdministratorActivity(input);

    return {

      success: true,

      data,

    };

  } catch (error) {

    return handleBulkActionError<
      AdministratorActivityResult
    >(error);

  }
}