import "server-only";

import {
  randomUUID,
} from "node:crypto";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import {
  getIdCardEligibility,
} from "./id-card-eligibility.service";

import {
  generateIdCardCredential,
} from "../utils/id-card-token";

import {
  createIdCardVerificationUrl,
} from "../utils/id-card-verification-url";

import {
  idCardReissuanceRequestSchema,
  idCardReissuanceResultSchema,
} from "../schemas/id-card-lifecycle.schema";

import {
  ID_CARD_LIFECYCLE_MESSAGES,
} from "../constants/id-card-lifecycle.constants";

import type {
  IdCardReissuanceResult,
} from "../types/id-card-lifecycle.types";

export async function reissueParticipantIdCard(
  input: unknown
): Promise<IdCardReissuanceResult> {
  const parsed =
    idCardReissuanceRequestSchema.parse(
      input
    );

  const access =
    await authorizeIdCardAccess(
      "GENERATE"
    );

  const supabase =
    await createClient();

  const {
    data: previousCard,
    error: cardError,
  } = await supabase
    .from("participant_id_cards")
    .select(
      "id, participant_id, state_id, edition_id, version"
    )
    .eq(
      "id",
      parsed.cardId
    )
    .maybeSingle();

  if (cardError) {
    handleDatabaseError(cardError);
  }

  if (!previousCard) {
    throw new BulkManagementError(
      "ID card not found.",
      "NOT_FOUND"
    );
  }

  await authorizeIdCardStateAccess(
    previousCard.state_id,
    "GENERATE"
  );

  const eligibility =
    await getIdCardEligibility({
      participantId:
        previousCard.participant_id,
    });

  if (!eligibility.eligible) {
    throw new BulkManagementError(
      ID_CARD_LIFECYCLE_MESSAGES
        .INELIGIBLE,

      "CONFLICT"
    );
  }

  // Generate the replacement identifier
  // and its completely new credential.

  const newCardId =
    randomUUID();

  const credential =
    generateIdCardCredential(
      newCardId
    );

  // Validate the public URL configuration
  // before issuing the replacement.

  createIdCardVerificationUrl(
    credential.token
  );

  const privileged =
    createPrivilegedClient();

  const {
    data,
    error,
  } = await privileged.rpc(
    "reissue_participant_id_card",

    {
      p_actor_id:
        access.adminId,

      p_request_id:
        parsed.requestId,

      p_previous_card_id:
        previousCard.id,

      p_new_card_id:
        newCardId,

      p_reason:
        parsed.reason,

      p_token_hash:
        credential.tokenHash,

      p_encrypted_token:
        credential.encryptedToken,

      p_key_version:
        credential.keyVersion,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    idCardReissuanceResultSchema.safeParse(
      data
    );

  if (!result.success) {
    throw new BulkManagementError(
      "Unable to confirm replacement card issuance.",
      "INTERNAL_ERROR"
    );
  }

  if (
    result.data.participantId !==
      previousCard.participant_id ||

    result.data.previousCardId !==
      previousCard.id ||

    result.data.version !==
      previousCard.version + 1
  ) {
    throw new BulkManagementError(
      "Invalid replacement card response.",
      "INTERNAL_ERROR"
    );
  }

  return result.data;
}