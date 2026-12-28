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
  getMyAdministratorProfile,
  updateMyAdministratorProfile,
} from "../services/profile.service";

import type {
  AdministratorPersonalProfile,
  UpdateAdministratorProfileResult,
} from "../types/profile.types";


export async function getMyAdministratorProfileAction():
  Promise<
    BulkActionResult<AdministratorPersonalProfile>
  > {

  try {

    const data =
      await getMyAdministratorProfile();

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      AdministratorPersonalProfile
    >(error);

  }
}


export async function updateMyAdministratorProfileAction(
  input: unknown
): Promise<
  BulkActionResult<UpdateAdministratorProfileResult>
> {

  try {

    const data =
      await updateMyAdministratorProfile(
        input
      );

    revalidatePath("/profile");

    revalidatePath("/administrators");

    revalidatePath("/", "layout");

    return {
      success: true,
      data,
    };

  } catch (error) {

    return handleBulkActionError<
      UpdateAdministratorProfileResult
    >(error);

  }
}