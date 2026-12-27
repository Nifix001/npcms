import "server-only";

import { randomUUID } from "node:crypto";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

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
  idCardIssuanceSchema,
} from "../schemas/id-card.schema";

import {
  idCardIssuanceResultSchema,
} from "../schemas/id-card-issuance.schema";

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
  ID_CARD_ISSUANCE_MESSAGES,
} from "../constants/id-card-issuance.constants";

import type {
  IdCardIssuanceResult,
} from "../types/id-card-issuance.types";

export async function issueParticipantIdCard(
  input: unknown
): Promise<IdCardIssuanceResult> {
  const {
    participantId,
    requestId,
  } = idCardIssuanceSchema.parse(input);

  const access =
    await authorizeIdCardAccess("GENERATE");

  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const eligibility =
    await getIdCardEligibility({
      participantId,
    });

  await authorizeIdCardStateAccess(
    eligibility.stateId,
    "GENERATE"
  );

  if (!eligibility.eligible) {
    throw new BulkManagementError(
      ID_CARD_ISSUANCE_MESSAGES.INELIGIBLE,
      "CONFLICT"
    );
  }

  // Generate the proposed card identifier on the server.
  const proposedCardId = randomUUID();

  let credential;

  try {
    credential =
      generateIdCardCredential(
        proposedCardId
      );

    // Validate the configured verification origin
    // before issuing an official card.
    createIdCardVerificationUrl(
      credential.token
    );
  } catch {
    throw new BulkManagementError(
      "ID card credential configuration is unavailable.",
      "INTERNAL_ERROR"
    );
  }

  const privileged =
    createPrivilegedClient();

  const { data, error } =
    await privileged.rpc(
      "issue_participant_id_card",
      {
        p_actor_id: access.adminId,

        p_request_id: requestId,

        p_participant_id: participantId,

        p_card_id: proposedCardId,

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

  const parsed =
    idCardIssuanceResultSchema.safeParse(
      data
    );

  if (!parsed.success) {
    throw new BulkManagementError(
      "The ID card issuance result could not be validated. Check existing cards before retrying.",
      "INTERNAL_ERROR"
    );
  }

  if (
    parsed.data.participantId !==
    participantId
  ) {
    throw new BulkManagementError(
      "The issued card could not be validated.",
      "INTERNAL_ERROR"
    );
  }

  // Never return the raw token, digest,
  // encrypted token or encryption key.
  return parsed.data;
}