import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  authorizeAction,
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  administratorPersonalProfileSchema,
  administratorProfileHistorySchema,
  updateAdministratorProfileSchema,
  updateAdministratorProfileResultSchema,
} from "../schemas/profile.schema";

import {
  PROFILE_MESSAGES,
} from "../constants/profile.constants";

import type {
  AdministratorPersonalProfile,
  AdministratorProfileHistoryRecord,
  AdministratorProfilePageData,
  UpdateAdministratorProfileResult,
} from "../types/profile.types";


export async function getMyAdministratorProfile():
  Promise<AdministratorPersonalProfile> {

  const admin =
    await authorizeAction(
      PERMISSIONS.PROFILE_VIEW
    );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_my_administrator_profile"
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorPersonalProfileSchema
      .safeParse(data);

  if (!parsed.success) {

    throw new BulkManagementError(
      PROFILE_MESSAGES.INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );

  }

  if (
    parsed.data.userId !== admin.id
  ) {

    throw new AuthorizationError(
      "Profile scope mismatch."
    );

  }

  return parsed.data;
}


export async function getMyAdministratorProfileHistory():
  Promise<AdministratorProfileHistoryRecord[]> {

  await authorizeAction(
    PERMISSIONS.PROFILE_VIEW
  );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_my_administrator_profile_history"
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorProfileHistorySchema
      .safeParse(data);

  if (!parsed.success) {

    throw new BulkManagementError(
      PROFILE_MESSAGES.INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );

  }

  return parsed.data;
}


export async function getAdministratorProfilePageData():
  Promise<AdministratorProfilePageData> {

  const [profile, history] =
    await Promise.all([

      getMyAdministratorProfile(),

      getMyAdministratorProfileHistory(),

    ]);

  return {
    profile,
    history,
  };
}


export async function updateMyAdministratorProfile(
  input: unknown
): Promise<UpdateAdministratorProfileResult> {

  const admin =
    await authorizeAction(
      PERMISSIONS.PROFILE_UPDATE
    );

  const request =
    updateAdministratorProfileSchema
      .parse(input);

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(

      "update_my_administrator_profile",

      {
        p_request_id:
          request.requestId,

        p_full_name:
          request.fullName,

        p_expected_full_name:
          request.expectedFullName,
      }

    );

  if (error) {

    if (error.code === "55000") {

      throw new BulkManagementError(
        PROFILE_MESSAGES.PROFILE_CONFLICT,

        "CONFLICT"
      );

    }

    handleDatabaseError(error);
  }

  const parsed =
    updateAdministratorProfileResultSchema
      .safeParse(data);

  if (
    !parsed.success ||

    parsed.data.userId !== admin.id ||

    parsed.data.fullName !== request.fullName
  ) {

    throw new BulkManagementError(
      PROFILE_MESSAGES.INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );

  }

  return parsed.data;
}