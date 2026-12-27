import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createPrivilegedClient } from "@/lib/supabase/privileged";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import { idCardRevocationSchema } from "../schemas/id-card.schema";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import type {
  IdCardRevocationResult,
} from "../types/id-card-qr.types";

export async function revokeIdCard(
  input: unknown
): Promise<IdCardRevocationResult> {
  const { cardId, reason } =
    idCardRevocationSchema.parse(input);

  const access = await authorizeIdCardAccess("GENERATE");

  const supabase = await createClient();

  const { data: card, error: cardError } = await supabase
    .from("participant_id_cards")
    .select("id, state_id")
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
    "GENERATE"
  );

  const privileged = createPrivilegedClient();

  const { data, error } = await privileged.rpc(
    "revoke_participant_id_card",
    {
      p_card_id: cardId,
      p_actor_id: access.adminId,
      p_reason: reason,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "ID card revocation could not be completed.",
      "INTERNAL_ERROR"
    );
  }

  return {
    cardId: data.id,
    status: data.status,
    invalidatedAt: data.invalidated_at,
  };
}