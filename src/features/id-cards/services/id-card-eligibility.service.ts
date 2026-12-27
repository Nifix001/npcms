import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  idCardEligibilityRequestSchema,
  idCardEligibilitySchema,
} from "../schemas/id-card-issuance.schema";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import type {
  IdCardEligibility,
} from "../types/id-card-issuance.types";

export async function getIdCardEligibility(
  input: unknown
): Promise<IdCardEligibility> {
  const { participantId } =
    idCardEligibilityRequestSchema.parse(input);

  await authorizeIdCardAccess("VIEW");

  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const supabase = await createClient();

  const {
    data: participant,
    error: participantError,
  } = await supabase
    .from("participants")
    .select("id, state_id")
    .eq("id", participantId)
    .maybeSingle();

  if (participantError) {
    handleDatabaseError(participantError);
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

  const { data, error } = await supabase.rpc(
    "get_id_card_eligibility",
    {
      p_participant_id: participantId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const parsed =
    idCardEligibilitySchema.safeParse(data);

  if (!parsed.success) {
    throw new BulkManagementError(
      "Participant eligibility could not be evaluated.",
      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.participantId !== participantId ||
    parsed.data.stateId !== participant.state_id
  ) {
    throw new BulkManagementError(
      "Participant eligibility could not be validated.",
      "INTERNAL_ERROR"
    );
  }

  return parsed.data;
}