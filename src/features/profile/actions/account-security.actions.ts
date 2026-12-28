"use server";

import {
  changeMyAdministratorPassword,
} from "../services/account-security.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  ChangeAdministratorPasswordResult,
} from "../types/profile.types";


export async function changeMyAdministratorPasswordAction(
  input: unknown
): Promise<
  BulkActionResult<ChangeAdministratorPasswordResult>
> {

  try {

    const data =
      await changeMyAdministratorPassword(
        input
      );

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      ChangeAdministratorPasswordResult
    >(error);

  }
}