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
  dashboardComplianceFiltersSchema,
  dashboardComplianceSchema,
} from "../schemas/dashboard-compliance.schema";

import type {
  DashboardCompliance,
} from "../types/dashboard-compliance.types";

export async function getDashboardCompliance(
  input: unknown
): Promise<DashboardCompliance> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const filters =
    dashboardComplianceFiltersSchema.parse(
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
      filters.stateId !==
        admin.stateUuid
    ) {
      throw new BulkManagementError(
        "Cross-state compliance analytics access denied.",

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
      "get_dashboard_compliance_analytics",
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
    dashboardComplianceSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "Dashboard compliance data could not be validated.",

      "INTERNAL_ERROR"
    );
  }

  const compliance =
    parsed.data;

  if (
    compliance.stateId !==
      effectiveStateId
  ) {
    throw new BulkManagementError(
      "Dashboard compliance authorization mismatch.",

      "FORBIDDEN"
    );
  }

  if (
    compliance.editionId !==
      filters.editionId
  ) {
    throw new BulkManagementError(
      "Dashboard compliance edition mismatch.",

      "INTERNAL_ERROR"
    );
  }

  return compliance;
}