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
  administratorActivityFiltersSchema,
  administratorActivityResultSchema,
} from "../schemas/administrator-activity.schema";

import {
  ADMINISTRATOR_ACTIVITY_MESSAGES,
} from "../constants/administrator-activity.constants";

import type {
  AdministratorActivityResult,
} from "../types/administrator-activity.types";


export async function getAdministratorActivity(
  input: unknown = {}
): Promise<AdministratorActivityResult> {

  // Every active administrator may view their
  // permitted activity scope.

  const admin =
    await authorizeAction(
      PERMISSIONS.PROFILE_VIEW
    );

  const filters =
    administratorActivityFiltersSchema
      .parse(input);

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(

      "get_administrator_activity",

      {
        p_search:
          filters.search || undefined,

        p_activity_type:
          filters.activityType === "ALL"
            ? undefined
            : filters.activityType,

        p_page:
          filters.page,

        p_page_size:
          filters.pageSize,
      }

    );

  if (error) {

    handleDatabaseError(error);

  }

  const parsed =
    administratorActivityResultSchema
      .safeParse(data);

  if (!parsed.success) {

    throw new BulkManagementError(

      ADMINISTRATOR_ACTIVITY_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"

    );

  }

  const result =
    parsed.data;

  if (

    result.page !== filters.page ||

    result.pageSize !== filters.pageSize

  ) {

    throw new BulkManagementError(

      ADMINISTRATOR_ACTIVITY_MESSAGES
        .INVALID_RESPONSE,

      "INTERNAL_ERROR"

    );

  }

  // Additional application-level protection
  // for state administrator activity.

  if (admin.role === "STATE_ADMIN") {

    const unauthorizedRecord =
      result.records.some(

        (record) =>
          record.targetUserId !== admin.id

      );

    if (unauthorizedRecord) {

      throw new BulkManagementError(

        "Activity scope mismatch.",

        "FORBIDDEN"

      );

    }

  }

  return result;
}