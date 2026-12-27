import "server-only";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  idCardVerificationRequestSchema,
} from "../schemas/id-card-qr.schema";

import {
  ID_CARD_VERIFICATION_MESSAGES,
} from "../constants/id-card-qr.constants";

import {
  hashIdCardToken,
} from "../utils/id-card-token";

import type {
  IdCardVerificationResult,
} from "../types/id-card-qr.types";

function invalidResult():
  IdCardVerificationResult {
  return {
    valid: false,

    message:
      ID_CARD_VERIFICATION_MESSAGES.INVALID,
  };
}

export async function verifyIdCardToken(
  input: unknown
): Promise<IdCardVerificationResult> {
  const parsed =
    idCardVerificationRequestSchema.safeParse(
      input
    );

  if (!parsed.success) {
    return invalidResult();
  }

  let tokenHash: string;

  try {
    tokenHash =
      hashIdCardToken(
        parsed.data.token
      );
  } catch {
    return invalidResult();
  }

  const privileged =
    createPrivilegedClient();

  const {
    data,
    error,
  } = await privileged.rpc(
    "verify_id_card_credential",

    {
      p_token_hash: tokenHash,
    }
  );

  if (error) {
    throw new BulkManagementError(
      "ID card verification is temporarily unavailable.",
      "INTERNAL_ERROR"
    );
  }

  if (data !== true) {
    return invalidResult();
  }

  return {
    valid: true,

    message:
      ID_CARD_VERIFICATION_MESSAGES.VALID,
  };
}