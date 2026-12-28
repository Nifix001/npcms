import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeAdministratorManagement,
} from "./administrator-management-authorization.service";

import {
  administratorUserIdSchema,
} from "../schemas/administrator-management.schema";

import {
  administratorAccountStatusDetailsSchema,
  administratorStatusChangeRequestSchema,
  administratorStatusChangeResultSchema,
  administratorStatusHistorySchema,
} from "../schemas/administrator-status.schema";

import {
  ADMINISTRATOR_STATUS_MESSAGES,
} from "../constants/administrator-status.constants";

import type {
  AdministratorAccountStatusDetails,
  AdministratorStatusChangeResult,
  AdministratorStatusHistoryRecord,
  AdministratorStatusPageData,
} from "../types/administrator-status.types";


export async function getAdministratorAccountStatus(
  input: unknown
): Promise<AdministratorAccountStatusDetails> {

  const { userId } =
    administratorUserIdSchema.parse(input);

  await authorizeAdministratorManagement({
    userId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_administrator_account_status",
      {
        p_user_id: userId,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorAccountStatusDetailsSchema
      .safeParse(data);

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_STATUS_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.userId !== userId
  ) {
    throw new AuthorizationError(
      "Administrator scope mismatch."
    );
  }

  return parsed.data;
}


export async function getAdministratorStatusHistory(
  input: unknown
): Promise<AdministratorStatusHistoryRecord[]> {

  const { userId } =
    administratorUserIdSchema.parse(input);

  await authorizeAdministratorManagement({
    userId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_administrator_status_history",
      {
        p_user_id: userId,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorStatusHistorySchema
      .safeParse(data);

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_STATUS_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.some(
      (record) =>
        record.userId !== userId
    )
  ) {
    throw new AuthorizationError(
      "Administrator history scope mismatch."
    );
  }

  return parsed.data;
}


export async function getAdministratorStatusPageData(
  input: unknown
): Promise<AdministratorStatusPageData> {

  const { userId } =
    administratorUserIdSchema.parse(input);

  const [account, history] =
    await Promise.all([

      getAdministratorAccountStatus({
        userId,
      }),

      getAdministratorStatusHistory({
        userId,
      }),

    ]);

  return {
    account,
    history,
  };
}


export async function changeAdministratorAccountStatus(
  input: unknown
): Promise<AdministratorStatusChangeResult> {

  const request =
    administratorStatusChangeRequestSchema
      .parse(input);

  await authorizeAdministratorManagement({
    userId: request.userId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "change_administrator_account_status",
      {
        p_request_id:
          request.requestId,

        p_user_id:
          request.userId,

        p_active:
          request.active,

        p_expected_status_version:
          request.expectedStatusVersion,

        p_expected_assignment_version:
          request.expectedAssignmentVersion,

        p_reason:
          request.reason,
      }
    );

  if (error) {

    if (error.code === "55000") {
      throw new BulkManagementError(
        ADMINISTRATOR_STATUS_MESSAGES
          .CONFLICT,

        "CONFLICT"
      );
    }

    handleDatabaseError(error);
  }

  const parsed =
    administratorStatusChangeResultSchema
      .safeParse(data);

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_STATUS_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  const result =
    parsed.data;

  if (
    result.userId !== request.userId ||

    result.active !== request.active ||

    result.statusVersion !==
      request.expectedStatusVersion + 1
  ) {
    throw new BulkManagementError(
      ADMINISTRATOR_STATUS_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  return result;
}