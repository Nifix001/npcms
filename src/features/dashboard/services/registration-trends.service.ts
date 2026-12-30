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
  registrationTrendFiltersSchema,
  registrationTrendsSchema,
} from "../schemas/registration-trends.schema";

import type {
  RegistrationTrends,
} from "../types/registration-trends.types";

export async function getRegistrationTrends(
  input: unknown
): Promise<RegistrationTrends> {
  const admin = await authorizeAction(
    PERMISSIONS.DASHBOARD_VIEW
  );

  const filters =
    registrationTrendFiltersSchema.parse(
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
        "Cross-state registration analytics access denied.",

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
      "get_dashboard_registration_trends",
      {
        p_edition_id:
          filters.editionId,

        p_state_id:
          effectiveStateId ?? undefined,

        p_days:
          filters.days,

        p_granularity:
          filters.granularity,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    registrationTrendsSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "Registration trend data could not be validated.",

      "INTERNAL_ERROR"
    );
  }

  const trends = parsed.data;

  if (
    trends.stateId !==
      effectiveStateId
  ) {
    throw new BulkManagementError(
      "Registration trend authorization scope mismatch.",

      "FORBIDDEN"
    );
  }

  if (
    trends.editionId !==
      filters.editionId ||

    trends.days !==
      filters.days ||

    trends.granularity !==
      filters.granularity
  ) {
    throw new BulkManagementError(
      "Registration trend filters do not match the response.",

      "INTERNAL_ERROR"
    );
  }

  return trends;
}