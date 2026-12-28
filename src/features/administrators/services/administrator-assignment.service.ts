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
  authorizeAdministratorRoleAssignment,
} from "./administrator-management-authorization.service";

import {
  getAdministratorInvitationOptions,
} from "./administrator-invitation-options.service";

import {
  administratorUserIdSchema,
} from "../schemas/administrator-management.schema";

import {
  administratorAssignmentSchema,
  administratorAssignmentRequestSchema,
  administratorAssignmentResultSchema,
  administratorAssignmentHistorySchema,
} from "../schemas/administrator-assignment.schema";

import {
  ADMINISTRATOR_ASSIGNMENT_MESSAGES,
} from "../constants/administrator-assignment.constants";

import type {
  AdministratorAssignment,
  AdministratorAssignmentResult,
  AdministratorAssignmentHistoryRecord,
  AdministratorAssignmentPageData,
} from "../types/administrator-assignment.types";


export async function getAdministratorAssignment(
  input: unknown
): Promise<AdministratorAssignment> {
  const { userId } =
    administratorUserIdSchema.parse(input);

  await authorizeAdministratorManagement({
    userId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_administrator_assignment",

      {
        p_user_id: userId,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorAssignmentSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  if (parsed.data.userId !== userId) {
    throw new AuthorizationError(
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  return parsed.data;
}


export async function getAdministratorAssignmentHistory(
  input: unknown
): Promise<AdministratorAssignmentHistoryRecord[]> {
  const { userId } =
    administratorUserIdSchema.parse(input);

  await authorizeAdministratorManagement({
    userId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_administrator_assignment_history",

      {
        p_user_id: userId,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorAssignmentHistorySchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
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
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  return parsed.data;
}


export async function getAdministratorAssignmentPageData(
  input: unknown
): Promise<AdministratorAssignmentPageData> {
  const { userId } =
    administratorUserIdSchema.parse(input);

  const assignment =
    await getAdministratorAssignment({
      userId,
    });

  const [options, history] =
    await Promise.all([
      getAdministratorInvitationOptions(),

      getAdministratorAssignmentHistory({
        userId,
      }),
    ]);

  return {
    assignment,

    options,

    history,
  };
}


export async function changeAdministratorAssignment(
  input: unknown
): Promise<AdministratorAssignmentResult> {
  const request =
    administratorAssignmentRequestSchema.parse(
      input
    );

  await authorizeAdministratorManagement({
    userId: request.userId,
  });

  await authorizeAdministratorRoleAssignment({
    role: request.role,

    stateId: request.stateId,
  });

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "change_administrator_assignment",

      {
        p_request_id:
          request.requestId,

        p_user_id:
          request.userId,

        p_new_role:
          request.role,

        p_new_state_id:
          request.stateId as string,

        p_expected_version:
          request.expectedVersion,

        p_reason:
          request.reason,
      }
    );

  if (error) {
    if (error.code === "55000") {
      throw new BulkManagementError(
        ADMINISTRATOR_ASSIGNMENT_MESSAGES
          .STALE_ASSIGNMENT,

        "CONFLICT"
      );
    }

    handleDatabaseError(error);
  }

  const parsed =
    administratorAssignmentResultSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  const result = parsed.data;

  if (
    result.userId !== request.userId ||

    result.role !== request.role ||

    result.stateId !== request.stateId ||

    result.assignmentVersion !==
      request.expectedVersion + 1
  ) {
    throw new BulkManagementError(
      ADMINISTRATOR_ASSIGNMENT_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"
    );
  }

  return result;
}