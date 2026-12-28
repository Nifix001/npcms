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
  changeAdministratorAssignment,
  getAdministratorAssignment,
  getAdministratorAssignmentHistory,
} from "../services/administrator-assignment.service";

import type {
  AdministratorAssignment,
  AdministratorAssignmentResult,
  AdministratorAssignmentHistoryRecord,
} from "../types/administrator-assignment.types";


export async function getAdministratorAssignmentAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorAssignment>
> {
  try {
    const data =
      await getAdministratorAssignment(input);

    return {
      success: true,
      data,
    };

  } catch (error) {
    return handleBulkActionError<
      AdministratorAssignment
    >(error);
  }
}


export async function getAdministratorAssignmentHistoryAction(
  input: unknown
): Promise<
  BulkActionResult<
    AdministratorAssignmentHistoryRecord[]
  >
> {
  try {
    const data =
      await getAdministratorAssignmentHistory(
        input
      );

    return {
      success: true,
      data,
    };

  } catch (error) {
    return handleBulkActionError<
      AdministratorAssignmentHistoryRecord[]
    >(error);
  }
}


export async function changeAdministratorAssignmentAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorAssignmentResult>
> {
  try {
    const data =
      await changeAdministratorAssignment(
        input
      );

    revalidatePath(
      "/administrators"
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
      AdministratorAssignmentResult
    >(error);
  }
}