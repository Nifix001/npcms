import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  idCardListFiltersSchema,
  idCardIdSchema,
} from "../schemas/id-card.schema";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
  resolveIdCardStateScope,
} from "./id-card-authorization.service";

import type {
  IdCardListItem,
  IdCardListResult,
  IdCardHistoryResult,
  IdCardSummary,
  IdCardStatus,
} from "../types/id-card.types";

const CARD_SELECT = `
  id,
  participant_id,
  state_id,
  edition_id,
  card_number,
  version,
  status,
  issued_by,
  issued_at,
  expires_at,
  invalidated_at,
  invalidation_reason,
  previous_card_id
` as const;

function resolveEffectiveStatus(
  status: IdCardStatus,

  expiresAt: string,

  now: number
): IdCardStatus {
  if (
    status === "ACTIVE" &&
    new Date(expiresAt).getTime() <= now
  ) {
    return "EXPIRED";
  }

  return status;
}

function normalizeCard(
  card: IdCardListItem,

  now: number
): IdCardListItem {
  return {
    ...card,

    status:
      resolveEffectiveStatus(
        card.status,
        card.expires_at,
        now
      ),
  };
}

export async function listIdCards(
  input: unknown = {}
): Promise<IdCardListResult> {
  const filters =
    idCardListFiltersSchema.parse(input);

  const { stateId } =
    await resolveIdCardStateScope(
      filters.stateId,
      "VIEW"
    );

  const supabase =
    await createClient();

  const now = Date.now();

  const nowIso =
    new Date(now).toISOString();

  const start =
    (filters.page - 1) *
    filters.pageSize;

  const end =
    start + filters.pageSize - 1;

  let query = supabase
    .from("participant_id_cards")
    .select(
      CARD_SELECT,
      { count: "exact" }
    );

  if (stateId) {
    query = query.eq(
      "state_id",
      stateId
    );
  }

  if (filters.editionId) {
    query = query.eq(
      "edition_id",
      filters.editionId
    );
  }

  if (filters.participantId) {
    query = query.eq(
      "participant_id",
      filters.participantId
    );
  }

  if (filters.status === "ACTIVE") {
    query = query
      .eq("status", "ACTIVE")
      .gt("expires_at", nowIso);
  } else if (
    filters.status === "EXPIRED"
  ) {
    query = query.or(
      `status.eq.EXPIRED,and(status.eq.ACTIVE,expires_at.lte.${nowIso})`
    );
  } else if (filters.status) {
    query = query.eq(
      "status",
      filters.status
    );
  }

  if (filters.search) {
    query = query.ilike(
      "card_number",
      `%${filters.search}%`
    );
  }

  const {
    data,
    count,
    error,
  } = await query
    .order(
      "issued_at",
      { ascending: false }
    )
    .order(
      "id",
      { ascending: false }
    )
    .range(start, end);

  if (error) {
    handleDatabaseError(error);
  }

  const total = count ?? 0;

  return {
    data:
      (data ?? []).map(
        (card) =>
          normalizeCard(card, now)
      ),

    total,

    page: filters.page,

    pageSize: filters.pageSize,

    totalPages:
      Math.max(
        1,
        Math.ceil(
          total / filters.pageSize
        )
      ),
  };
}

export async function getIdCardHistory(
  input: unknown
): Promise<IdCardHistoryResult> {
  const { cardId } =
    idCardIdSchema.parse(input);

  await authorizeIdCardAccess("VIEW");

  const supabase =
    await createClient();

  const {
    data: card,
    error: cardError,
  } = await supabase
    .from("participant_id_cards")
    .select(CARD_SELECT)
    .eq("id", cardId)
    .maybeSingle();

  if (cardError) {
    handleDatabaseError(cardError);
  }

  if (!card) {
    throw new BulkManagementError(
      "ID card not found.",
      "NOT_FOUND"
    );
  }

  await authorizeIdCardStateAccess(
    card.state_id,
    "VIEW"
  );

  const {
    data: events,
    error: eventsError,
  } = await supabase
    .from("participant_id_card_events")
    .select("*")
    .eq("card_id", card.id)
    .eq("state_id", card.state_id)
    .eq("edition_id", card.edition_id)
    .order(
      "created_at",
      { ascending: false }
    )
    .order(
      "id",
      { ascending: false }
    )
    .limit(100);

  if (eventsError) {
    handleDatabaseError(eventsError);
  }

  return {
    card:
      normalizeCard(
        card,
        Date.now()
      ),

    events: events ?? [],
  };
}

export async function getIdCardSummary(
  input: unknown = {}
): Promise<IdCardSummary> {
  const filters =
    idCardListFiltersSchema.parse(input);

  const { stateId } =
    await resolveIdCardStateScope(
      filters.stateId,
      "VIEW"
    );

  const supabase =
    await createClient();

  const now =
    new Date().toISOString();

  function createCountQuery() {
    let query = supabase
      .from("participant_id_cards")
      .select("id", {
        count: "exact",
        head: true,
      });

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    if (filters.editionId) {
      query = query.eq(
        "edition_id",
        filters.editionId
      );
    }

    return query;
  }

  const results =
    await Promise.all([
      createCountQuery(),

      createCountQuery()
        .eq("status", "ACTIVE")
        .gt("expires_at", now),

      createCountQuery()
        .eq("status", "REVOKED"),

      createCountQuery()
        .eq("status", "SUPERSEDED"),

      createCountQuery()
        .or(
          `status.eq.EXPIRED,and(status.eq.ACTIVE,expires_at.lte.${now})`
        ),
    ]);

  for (const result of results) {
    if (result.error) {
      handleDatabaseError(result.error);
    }
  }

  return {
    totalCards:
      results[0].count ?? 0,

    activeCards:
      results[1].count ?? 0,

    revokedCards:
      results[2].count ?? 0,

    supersededCards:
      results[3].count ?? 0,

    expiredCards:
      results[4].count ?? 0,
  };
}