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
  dashboardParticipationFiltersSchema,
  dashboardParticipationSchema,
} from "../schemas/dashboard-participation.schema";

import type {
  DashboardParticipation,
} from "../types/dashboard-participation.types";

export async function getDashboardParticipation(
  input: unknown
): Promise<DashboardParticipation> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const filters =
    dashboardParticipationFiltersSchema.parse(
      input
    );

  let effectiveStateId = filters.stateId;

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
        "Cross-state participation access denied.",

        "FORBIDDEN"
      );
    }

    effectiveStateId = admin.stateUuid;
  } else if (
    admin.role !== "SUPER_ADMIN" &&

    admin.role !== "NATIONAL_ADMIN"
  ) {
    throw new BulkManagementError(
      "Dashboard access denied.",

      "FORBIDDEN"
    );
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_dashboard_participation_breakdowns",
    {
      p_edition_id: filters.editionId,

      p_state_id:
        effectiveStateId ?? undefined,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    dashboardParticipationSchema.safeParse(data);

  if (!parsed.success) {
    throw new BulkManagementError(
      "Participation analytics could not be validated.",

      "INTERNAL_ERROR"
    );
  }

  const participation = parsed.data;

  if (
    participation.stateId !== effectiveStateId
  ) {
    throw new BulkManagementError(
      "Participation authorization scope mismatch.",

      "FORBIDDEN"
    );
  }

  if (
    participation.editionId !== filters.editionId
  ) {
    throw new BulkManagementError(
      "Participation edition mismatch.",

      "INTERNAL_ERROR"
    );
  }

  return participation;
}