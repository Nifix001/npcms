import { z } from "zod";

import {
  ID_CARD_QR_CONFIG,
  ID_CARD_TOKEN_PATTERN,
  ID_CARD_TOKEN_HASH_PATTERN,
  ID_CARD_ENCRYPTED_TOKEN_PATTERN,
} from "../constants/id-card-qr.constants";

export const idCardTokenSchema = z
  .string()
  .length(ID_CARD_QR_CONFIG.TOKEN_LENGTH)
  .regex(
    ID_CARD_TOKEN_PATTERN,
    "Invalid ID card verification token."
  );

export const idCardTokenHashSchema = z
  .string()
  .length(ID_CARD_QR_CONFIG.HASH_LENGTH)
  .regex(ID_CARD_TOKEN_HASH_PATTERN);

export const idCardEncryptedTokenSchema = z
  .string()
  .min(40)
  .max(
    ID_CARD_QR_CONFIG.MAX_ENCRYPTED_TOKEN_LENGTH
  )
  .regex(ID_CARD_ENCRYPTED_TOKEN_PATTERN);

export const idCardVerificationRequestSchema = z
  .object({
    token: idCardTokenSchema,
  })
  .strict();

export const storedIdCardCredentialSchema = z
  .object({
    cardId: z.uuid(),

    tokenHash: idCardTokenHashSchema,

    encryptedToken:
      idCardEncryptedTokenSchema,

    keyVersion: z.literal(
      ID_CARD_QR_CONFIG.ENCRYPTION_KEY_VERSION
    ),
  })
  .strict();

export type IdCardVerificationRequest =
  z.infer<
    typeof idCardVerificationRequestSchema
  >;