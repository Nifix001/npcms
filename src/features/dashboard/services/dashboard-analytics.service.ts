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
  dashboardAnalyticsFiltersSchema,
  dashboardAnalyticsSchema,
} from "../schemas/dashboard-analytics.schema";

import type {
  DashboardAnalytics,
} from "../types/dashboard-analytics.types";

export async function getDashboardAnalytics(
  input: unknown
): Promise<DashboardAnalytics> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const filters =
    dashboardAnalyticsFiltersSchema.parse(
      input
    );

  let effectiveStateId =
    filters.stateId;

  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new BulkManagementError(
        "Your administrator account has no assigned state.",

        "FORBIDDEN"
      );
    }

    if (
      filters.stateId !== null &&
      filters.stateId !== admin.stateUuid
    ) {
      throw new BulkManagementError(
        "You cannot access another state's dashboard.",

        "FORBIDDEN"
      );
    }

    effectiveStateId =
      admin.stateUuid;
  }

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_dashboard_analytics",
      {
        p_edition_id:
          filters.editionId ?? undefined,

        p_state_id:
          effectiveStateId ?? undefined,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    dashboardAnalyticsSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "Dashboard analytics could not be validated.",

      "INTERNAL_ERROR"
    );
  }

  const result = parsed.data;

  if (
    result.scope.stateId !==
    effectiveStateId
  ) {
    throw new BulkManagementError(
      "Dashboard authorization scope mismatch.",

      "FORBIDDEN"
    );
  }

  if (
    admin.role === "STATE_ADMIN" &&
    result.scope.type !== "STATE"
  ) {
    throw new BulkManagementError(
      "National dashboard access is not permitted.",

      "FORBIDDEN"
    );
  }

  if (
    filters.editionId !== null &&
    result.edition.id !== filters.editionId
  ) {
    throw new BulkManagementError(
      "Dashboard championship edition mismatch.",

      "INTERNAL_ERROR"
    );
  }

  return result;
}