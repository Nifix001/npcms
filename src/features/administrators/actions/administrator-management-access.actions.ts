"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getAdministratorManagementAccess,
  getAdministratorTargetAccess,
} from "../services/administrator-management-authorization.service";

import type {
  AdministratorManagementAccess,
  AdministratorTargetAccess,
} from "../types/administrator-management.types";

export async function getAdministratorManagementAccessAction():
  Promise<
    BulkActionResult<AdministratorManagementAccess>
  > {

  try {
    const data =
      await getAdministratorManagementAccess();

    return {
      success: true,

      data,
    };
  } catch (error) {
    return handleBulkActionError<
      AdministratorManagementAccess
    >(error);
  }
}

export async function getAdministratorTargetAccessAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorTargetAccess>
> {
  try {
    const data =
      await getAdministratorTargetAccess(
        input
      );

    return {
      success: true,

      data,
    };
  } catch (error) {
    return handleBulkActionError<
      AdministratorTargetAccess
    >(error);
  }
}