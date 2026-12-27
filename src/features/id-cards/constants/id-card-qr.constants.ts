export const ID_CARD_QR_CONFIG = {
  TOKEN_VERSION: "v1",

  TOKEN_BYTES: 32,

  TOKEN_ENCODED_LENGTH: 43,

  TOKEN_LENGTH: 46,

  HASH_ALGORITHM: "sha256",

  HASH_LENGTH: 64,

  ENCRYPTION_ALGORITHM: "aes-256-gcm",

  ENCRYPTION_KEY_BYTES: 32,

  ENCRYPTION_KEY_VERSION: 1,

  ENCRYPTION_IV_BYTES: 12,

  ENCRYPTION_TAG_BYTES: 16,

  MAX_ENCRYPTED_TOKEN_LENGTH: 1024,

  VERIFICATION_PATH: "/verify/card",

  QR_ERROR_CORRECTION_LEVEL: "M",
} as const;

export const ID_CARD_VERIFICATION_MESSAGES = {
  VALID: "This NPCMS participant ID card is valid.",

  INVALID:
    "This ID card could not be verified or is no longer valid.",
} as const;

export const ID_CARD_TOKEN_PATTERN =
  /^v1\.[A-Za-z0-9_-]{43}$/;

export const ID_CARD_TOKEN_HASH_PATTERN =
  /^[a-f0-9]{64}$/;

export const ID_CARD_ENCRYPTED_TOKEN_PATTERN =
  /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;