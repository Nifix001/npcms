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
  dashboardFilterOptionsSchema,
} from "../schemas/dashboard-filter-options.schema";

import type {
  DashboardFilterOptions,
} from "../types/dashboard-filter-options.types";

export async function getDashboardFilterOptions():
  Promise<DashboardFilterOptions> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "get_dashboard_filter_options"
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    dashboardFilterOptionsSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "Dashboard filter options could not be validated.",
      "INTERNAL_ERROR"
    );
  }

  const options = parsed.data;

  if (admin.role === "STATE_ADMIN") {
    if (
      !admin.stateUuid ||
      options.canSelectState ||
      options.assignedStateId !==
        admin.stateUuid ||
      options.states.length !== 1 ||
      options.states[0]?.id !==
        admin.stateUuid
    ) {
      throw new BulkManagementError(
        "Dashboard state authorization mismatch.",
        "FORBIDDEN"
      );
    }
  } else if (
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN"
  ) {
    if (
      !options.canSelectState ||
      options.assignedStateId !== null
    ) {
      throw new BulkManagementError(
        "Dashboard national authorization mismatch.",
        "FORBIDDEN"
      );
    }
  } else {
    throw new BulkManagementError(
      "Dashboard access denied.",
      "FORBIDDEN"
    );
  }

  return options;
}