import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  administratorManagementAccessSchema,
  administratorTargetAccessSchema,
  administratorUserIdSchema,
  administratorRoleAssignmentSchema,
} from "../schemas/administrator-management.schema";

import {
  ADMINISTRATOR_MANAGEMENT_MESSAGES,
} from "../constants/administrator-management.constants";

import type {
  AdministratorManagementAccess,
  AdministratorTargetAccess,
  AdministratorRoleAssignment,
} from "../types/administrator-management.types";

export async function getAdministratorManagementAccess():
  Promise<AdministratorManagementAccess> {

  const admin =
    await authorizeAction(
      PERMISSIONS.ADMINISTRATORS_VIEW
    );

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "get_administrator_management_access"
  );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorManagementAccessSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .LOAD_ACCESS_FAILED,

      "INTERNAL_ERROR"
    );
  }

  const access = parsed.data;

  // Reject inconsistencies between the
  // authenticated session and database scope.

  if (
    access.actorId !== admin.id ||

    access.role !== admin.role ||

    access.stateId !==
      (admin.stateUuid ?? null)
  ) {
    throw new AuthorizationError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  const canManageState =
    hasPermission(
      admin.role,

      PERMISSIONS
        .ADMINISTRATORS_MANAGE_STATE
    );

  const canManageNational =
    hasPermission(
      admin.role,

      PERMISSIONS
        .ADMINISTRATORS_MANAGE_NATIONAL
    );

  if (
    access.canManageStateAdministrators !==
      canManageState ||

    access.canManageNationalAdministrators !==
      canManageNational
  ) {
    throw new AuthorizationError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  return access;
}

export async function getAdministratorTargetAccess(
  input: unknown
): Promise<AdministratorTargetAccess> {
  const { userId } =
    administratorUserIdSchema.parse(
      input
    );

  await getAdministratorManagementAccess();

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "get_administrator_target_access",

    {
      p_target_user_id: userId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    administratorTargetAccessSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .LOAD_ACCESS_FAILED,

      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.targetUserId !== userId
  ) {
    throw new AuthorizationError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  return parsed.data;
}

export async function authorizeAdministratorManagement(
  input: unknown
): Promise<AdministratorTargetAccess> {
  const targetAccess =
    await getAdministratorTargetAccess(
      input
    );

  if (!targetAccess.canManage) {
    throw new AuthorizationError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  return targetAccess;
}

export async function authorizeAdministratorRoleAssignment(
  input: unknown
): Promise<{
  access: AdministratorManagementAccess;

  assignment: AdministratorRoleAssignment;
}> {
  const assignment =
    administratorRoleAssignmentSchema.parse(
      input
    );

  const access =
    await getAdministratorManagementAccess();

  if (
    assignment.role === "NATIONAL_ADMIN" &&

    !access.canManageNationalAdministrators
  ) {
    throw new AuthorizationError(
      ADMINISTRATOR_MANAGEMENT_MESSAGES
        .ACCESS_DENIED
    );
  }

  if (
    assignment.role === "STATE_ADMIN"
  ) {
    if (
      !access.canManageStateAdministrators
    ) {
      throw new AuthorizationError(
        ADMINISTRATOR_MANAGEMENT_MESSAGES
          .ACCESS_DENIED
      );
    }

    const supabase =
      await createClient();

    const {
      data: state,
      error,
    } = await supabase
      .from("states")
      .select("id, is_active")
      .eq("id", assignment.stateId)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      handleDatabaseError(error);
    }

    if (!state) {
      throw new BulkManagementError(
        ADMINISTRATOR_MANAGEMENT_MESSAGES
          .INVALID_STATE,

        "VALIDATION_ERROR"
      );
    }
  }

  return {
    access,

    assignment,
  };
}