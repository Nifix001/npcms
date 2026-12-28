import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeIdCardAccess,
  resolveIdCardStateScope,
} from "./id-card-authorization.service";

import {
  idCardDashboardFiltersSchema,
  idCardDashboardResultSchema,
  idCardDashboardOptionsSchema,
} from "../schemas/id-card-dashboard.schema";

import type {
  IdCardDashboardResult,
  IdCardDashboardOptions,
} from "../types/id-card-dashboard.types";

export async function getIdCardDashboard(
  input: unknown = {}
): Promise<IdCardDashboardResult> {
  const filters =
    idCardDashboardFiltersSchema.parse(
      input
    );

  const { stateId } =
    await resolveIdCardStateScope(
      filters.stateId,
      "VIEW"
    );

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "get_id_card_dashboard",

    {
      p_state_id:
        stateId ?? undefined,

      p_edition_id:
        filters.editionId,

      p_status:
        filters.status,

      p_search:
        filters.search || undefined,

      p_page:
        filters.page,

      p_page_size:
        filters.pageSize,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    idCardDashboardResultSchema.safeParse(
      data
    );

  if (!result.success) {
    throw new BulkManagementError(
      "Unable to load the ID card dashboard.",
      "INTERNAL_ERROR"
    );
  }

  if (
    stateId &&
    result.data.cards.some(
      (card) =>
        card.stateId !== stateId
    )
  ) {
    throw new BulkManagementError(
      "Invalid dashboard jurisdiction.",
      "FORBIDDEN"
    );
  }

  return result.data;
}

export async function getIdCardDashboardOptions():
  Promise<IdCardDashboardOptions> {

  const access =
    await authorizeIdCardAccess(
      "VIEW"
    );

  const supabase =
    await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "get_id_card_dashboard_options"
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    idCardDashboardOptionsSchema.safeParse(
      data
    );

  if (!result.success) {
    throw new BulkManagementError(
      "Unable to load dashboard filters.",
      "INTERNAL_ERROR"
    );
  }

  if (access.role === "STATE_ADMIN") {
    return {
      ...result.data,

      states:
        result.data.states.filter(
          (state) =>
            state.id === access.stateId
        ),
    };
  }

  return result.data;
}