"use server";

import {
  revalidatePath,
} from "next/cache";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  changeAdministratorAccountStatus,
  getAdministratorAccountStatus,
  getAdministratorStatusHistory,
} from "../services/administrator-status.service";

import type {
  AdministratorAccountStatusDetails,
  AdministratorStatusChangeResult,
  AdministratorStatusHistoryRecord,
} from "../types/administrator-status.types";


export async function getAdministratorAccountStatusAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorAccountStatusDetails>
> {

  try {

    const data =
      await getAdministratorAccountStatus(
        input
      );

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      AdministratorAccountStatusDetails
    >(error);

  }
}


export async function getAdministratorStatusHistoryAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorStatusHistoryRecord[]>
> {

  try {

    const data =
      await getAdministratorStatusHistory(
        input
      );

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      AdministratorStatusHistoryRecord[]
    >(error);

  }
}


export async function changeAdministratorAccountStatusAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorStatusChangeResult>
> {

  try {

    const data =
      await changeAdministratorAccountStatus(
        input
      );

    revalidatePath("/administrators");

    revalidatePath(
      `/administrators/${data.userId}/status`
    );

    revalidatePath(
      `/administrators/${data.userId}/assignment`
    );

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      AdministratorStatusChangeResult
    >(error);

  }
}