import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  dashboardOperationsFiltersSchema,
  dashboardOperationsSchema,
} from "../schemas/dashboard-operations.schema";

import type {
  DashboardOperations,
} from "../types/dashboard-operations.types";

export async function getDashboardOperations(
  input: unknown
): Promise<DashboardOperations> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const filters =
    dashboardOperationsFiltersSchema.parse(
      input
    );

  let effectiveStateId =
    filters.stateId;

  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new BulkManagementError(
        "Administrator state assignment unavailable.",

        "FORBIDDEN"
      );
    }

    if (
      filters.stateId !== null &&

      filters.stateId !== admin.stateUuid
    ) {
      throw new BulkManagementError(
        "Cross-state operational activity access denied.",

        "FORBIDDEN"
      );
    }

    effectiveStateId =
      admin.stateUuid;
  } else if (
    admin.role !== "SUPER_ADMIN" &&

    admin.role !== "NATIONAL_ADMIN"
  ) {
    throw new BulkManagementError(
      "Dashboard access denied.",

      "FORBIDDEN"
    );
  }

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_dashboard_operational_activity",
      {
        p_edition_id:
          filters.editionId,

        p_state_id:
          effectiveStateId ?? undefined,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    dashboardOperationsSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "Dashboard operational activity could not be validated.",

      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.stateId !==
      effectiveStateId
  ) {
    throw new BulkManagementError(
      "Operational activity authorization scope mismatch.",

      "FORBIDDEN"
    );
  }

  if (
    parsed.data.editionId !==
      filters.editionId
  ) {
    throw new BulkManagementError(
      "Operational activity edition mismatch.",

      "INTERNAL_ERROR"
    );
  }

  return parsed.data;
}