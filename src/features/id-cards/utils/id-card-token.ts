import {
  randomBytes,
  createHash,
  createCipheriv,
  createDecipheriv,
  timingSafeEqual,
} from "node:crypto";

import {
  ID_CARD_QR_CONFIG,
} from "../constants/id-card-qr.constants";

import {
  idCardTokenSchema,
  idCardTokenHashSchema,
  idCardEncryptedTokenSchema,
} from "../schemas/id-card-qr.schema";

import type {
  GeneratedIdCardCredential,
} from "../types/id-card-qr.types";

function getEncryptionKey(): Buffer {
  const value =
    process.env.NPCMS_ID_CARD_ENCRYPTION_KEY;

  if (
    !value ||
    !/^[a-fA-F0-9]{64}$/.test(value)
  ) {
    throw new Error(
      "NPCMS ID card encryption key is not configured correctly."
    );
  }

  const key = Buffer.from(value, "hex");

  if (
    key.length !==
    ID_CARD_QR_CONFIG.ENCRYPTION_KEY_BYTES
  ) {
    throw new Error(
      "Invalid ID card encryption key length."
    );
  }

  return key;
}

function createAdditionalData(
  cardId: string
): Buffer {
  if (
    !/^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/.test(
      cardId
    )
  ) {
    throw new Error(
      "Invalid ID card identifier."
    );
  }

  return Buffer.from(
    `npcms:id-card:${cardId.toLowerCase()}:v1`,
    "utf8"
  );
}

function decodeCanonicalBase64Url(
  value: string
): Buffer {
  if (
    !value ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new Error(
      "Invalid credential encoding."
    );
  }

  const decoded = Buffer.from(
    value,
    "base64url"
  );

  if (
    decoded.toString("base64url") !== value
  ) {
    throw new Error(
      "Non-canonical credential encoding."
    );
  }

  return decoded;
}

export function generateIdCardToken(): string {
  const randomValue = randomBytes(
    ID_CARD_QR_CONFIG.TOKEN_BYTES
  ).toString("base64url");

  return idCardTokenSchema.parse(
    `${ID_CARD_QR_CONFIG.TOKEN_VERSION}.${randomValue}`
  );
}

export function hashIdCardToken(
  token: string
): string {
  const validatedToken =
    idCardTokenSchema.parse(token);

  const encoded =
    validatedToken.split(".")[1];

  const decoded =
    decodeCanonicalBase64Url(encoded);

  if (
    decoded.length !==
    ID_CARD_QR_CONFIG.TOKEN_BYTES
  ) {
    throw new Error(
      "Invalid ID card token length."
    );
  }

  return createHash(
    ID_CARD_QR_CONFIG.HASH_ALGORITHM
  )
    .update(validatedToken, "utf8")
    .digest("hex");
}

export function encryptIdCardToken(
  cardId: string,

  token: string
): string {
  const validatedToken =
    idCardTokenSchema.parse(token);

  // Also enforce canonical token encoding.
  hashIdCardToken(validatedToken);

  const key = getEncryptionKey();

  const iv = randomBytes(
    ID_CARD_QR_CONFIG.ENCRYPTION_IV_BYTES
  );

  const cipher = createCipheriv(
    ID_CARD_QR_CONFIG.ENCRYPTION_ALGORITHM,
    key,
    iv,
    {
      authTagLength:
        ID_CARD_QR_CONFIG.ENCRYPTION_TAG_BYTES,
    }
  );

  cipher.setAAD(
    createAdditionalData(cardId)
  );

  const encrypted = Buffer.concat([
    cipher.update(
      validatedToken,
      "utf8"
    ),

    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    ID_CARD_QR_CONFIG.TOKEN_VERSION,

    iv.toString("base64url"),

    authTag.toString("base64url"),

    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptIdCardToken(
  cardId: string,

  encryptedToken: string,

  keyVersion: number
): string {
  if (
    keyVersion !==
    ID_CARD_QR_CONFIG.ENCRYPTION_KEY_VERSION
  ) {
    throw new Error(
      "Unsupported credential encryption key version."
    );
  }

  const validated =
    idCardEncryptedTokenSchema.parse(
      encryptedToken
    );

  const [
    version,
    encodedIv,
    encodedTag,
    encodedCiphertext,
  ] = validated.split(".");

  if (
    version !==
    ID_CARD_QR_CONFIG.TOKEN_VERSION
  ) {
    throw new Error(
      "Unsupported credential version."
    );
  }

  const iv =
    decodeCanonicalBase64Url(encodedIv);

  const authTag =
    decodeCanonicalBase64Url(encodedTag);

  const ciphertext =
    decodeCanonicalBase64Url(
      encodedCiphertext
    );

  if (
    iv.length !==
      ID_CARD_QR_CONFIG.ENCRYPTION_IV_BYTES ||

    authTag.length !==
      ID_CARD_QR_CONFIG.ENCRYPTION_TAG_BYTES ||

    ciphertext.length !==
      ID_CARD_QR_CONFIG.TOKEN_LENGTH
  ) {
    throw new Error(
      "Invalid encrypted credential."
    );
  }

  const decipher = createDecipheriv(
    ID_CARD_QR_CONFIG.ENCRYPTION_ALGORITHM,

    getEncryptionKey(),

    iv,

    {
      authTagLength:
        ID_CARD_QR_CONFIG.ENCRYPTION_TAG_BYTES,
    }
  );

  decipher.setAAD(
    createAdditionalData(cardId)
  );

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),

    decipher.final(),
  ]).toString("utf8");

  hashIdCardToken(decrypted);

  return idCardTokenSchema.parse(
    decrypted
  );
}

export function compareIdCardTokenHash(
  token: string,

  expectedHash: string
): boolean {
  try {
    const validatedHash =
      idCardTokenHashSchema.parse(
        expectedHash
      );

    const actualHash =
      hashIdCardToken(token);

    return timingSafeEqual(
      Buffer.from(actualHash, "hex"),

      Buffer.from(validatedHash, "hex")
    );
  } catch {
    return false;
  }
}

export function generateIdCardCredential(
  cardId: string
): GeneratedIdCardCredential {
  const token =
    generateIdCardToken();

  return {
    token,

    tokenHash:
      hashIdCardToken(token),

    encryptedToken:
      encryptIdCardToken(
        cardId,
        token
      ),

    keyVersion:
      ID_CARD_QR_CONFIG.ENCRYPTION_KEY_VERSION,
  };
}