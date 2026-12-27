import "server-only";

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
  idCardIdSchema,
} from "../schemas/id-card.schema";

import {
  storedIdCardCredentialSchema,
} from "../schemas/id-card-qr.schema";

import {
  authorizeIdCardAccess,
  authorizeIdCardStateAccess,
} from "./id-card-authorization.service";

import {
  decryptIdCardToken,
  compareIdCardTokenHash,
} from "../utils/id-card-token";

import {
  createIdCardVerificationUrl,
} from "../utils/id-card-verification-url";

export async function getIdCardVerificationUrl(
  input: unknown
): Promise<string> {
  const { cardId } =
    idCardIdSchema.parse(input);

  const access =
    await authorizeIdCardAccess(
      "GENERATE"
    );

  const supabase =
    await createClient();

  const {
    data: card,
    error: cardError,
  } = await supabase
    .from("participant_id_cards")
    .select(`
      id,
      state_id,
      status,
      expires_at
    `)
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

  if (
    card.status !== "ACTIVE" ||

    new Date(
      card.expires_at
    ).getTime() <= Date.now()
  ) {
    throw new BulkManagementError(
      "This ID card is no longer valid.",
      "CONFLICT"
    );
  }

  const privileged =
    createPrivilegedClient();

  const {
    data,
    error,
  } = await privileged.rpc(
    "get_id_card_credential",

    {
      p_card_id: cardId,

      p_actor_id: access.adminId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const row = data?.[0];

  if (!row) {
    throw new BulkManagementError(
      "An active ID card credential was not found.",
      "NOT_FOUND"
    );
  }

  const credential =
    storedIdCardCredentialSchema.parse({
      cardId: row.card_id,

      tokenHash: row.token_hash,

      encryptedToken:
        row.encrypted_token,

      keyVersion: row.key_version,
    });

  if (
    credential.cardId !== cardId
  ) {
    throw new BulkManagementError(
      "ID card credential could not be validated.",
      "INTERNAL_ERROR"
    );
  }

  try {
    const token =
      decryptIdCardToken(
        credential.cardId,

        credential.encryptedToken,

        credential.keyVersion
      );

    const matches =
      compareIdCardTokenHash(
        token,

        credential.tokenHash
      );

    if (!matches) {
      throw new Error(
        "Credential integrity check failed."
      );
    }

    return createIdCardVerificationUrl(
      token
    );
  } catch {
    throw new BulkManagementError(
      "The ID card verification credential could not be recovered.",
      "INTERNAL_ERROR"
    );
  }
}