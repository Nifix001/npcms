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
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import {
  idCardLifecycleRequestSchema,
  participantIdCardLifecycleSchema,
} from "../schemas/id-card-lifecycle.schema";

import type {
  ParticipantIdCardLifecycle,
} from "../types/id-card-lifecycle.types";

export async function getParticipantIdCardLifecycle(
  input: unknown
): Promise<ParticipantIdCardLifecycle> {
  const parsed =
    idCardLifecycleRequestSchema.parse(
      input
    );

  await authorizeIdCardAccess(
    "VIEW"
  );

  const supabase =
    await createClient();

  const {
    data: participant,
    error: participantError,
  } = await supabase
    .from("participants")
    .select(
      "id, state_id, edition_id"
    )
    .eq(
      "id",
      parsed.participantId
    )
    .maybeSingle();

  if (participantError) {
    handleDatabaseError(
      participantError
    );
  }

  if (!participant) {
    throw new BulkManagementError(
      "Participant not found.",
      "NOT_FOUND"
    );
  }

  await authorizeIdCardStateAccess(
    participant.state_id,
    "VIEW"
  );

  const {
    data,
    error,
  } = await supabase.rpc(
    "get_participant_id_card_lifecycle",

    {
      p_participant_id:
        participant.id,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    participantIdCardLifecycleSchema.safeParse(
      data
    );

  if (!result.success) {
    throw new BulkManagementError(
      "Unable to load ID card history.",
      "INTERNAL_ERROR"
    );
  }

  if (
    result.data.participantId !==
      participant.id ||

    result.data.stateId !==
      participant.state_id ||

    result.data.editionId !==
      participant.edition_id
  ) {
    throw new BulkManagementError(
      "Invalid card history response.",
      "INTERNAL_ERROR"
    );
  }

  return result.data;
}