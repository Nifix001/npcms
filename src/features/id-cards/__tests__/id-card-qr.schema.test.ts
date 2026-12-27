import {
  describe,
  expect,
  it,
} from "vitest";

import {
  idCardTokenSchema,
  idCardTokenHashSchema,
  idCardEncryptedTokenSchema,
  idCardVerificationRequestSchema,
  storedIdCardCredentialSchema,
} from "../schemas/id-card-qr.schema";

const TOKEN =
  `v1.${"A".repeat(43)}`;

const HASH =
  "a".repeat(64);

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const ENCRYPTED_TOKEN = [
  "v1",

  "A".repeat(16),

  "B".repeat(22),

  "C".repeat(62),
].join(".");

describe("QR token schema", () => {
  it("accepts valid versioned tokens", () => {
    expect(
      idCardTokenSchema.safeParse(
        TOKEN
      ).success
    ).toBe(true);
  });

  it.each([
    "",

    "invalid",

    `v2.${"A".repeat(43)}`,

    `v1.${"A".repeat(42)}`,

    `v1.${"A".repeat(44)}`,

    `v1.${"!".repeat(43)}`,

    ` ${TOKEN}`,
  ])(
    "rejects malformed token %s",

    (token) => {
      expect(
        idCardTokenSchema.safeParse(
          token
        ).success
      ).toBe(false);
    }
  );
});

describe("QR token hash schema", () => {
  it("accepts SHA-256 hexadecimal hashes", () => {
    expect(
      idCardTokenHashSchema.safeParse(
        HASH
      ).success
    ).toBe(true);
  });

  it("rejects invalid hash characters", () => {
    expect(
      idCardTokenHashSchema.safeParse(
        "z".repeat(64)
      ).success
    ).toBe(false);
  });

  it("rejects incorrect hash lengths", () => {
    expect(
      idCardTokenHashSchema.safeParse(
        "a".repeat(63)
      ).success
    ).toBe(false);
  });
});

describe("Encrypted credential schema", () => {
  it("accepts the expected envelope format", () => {
    expect(
      idCardEncryptedTokenSchema.safeParse(
        ENCRYPTED_TOKEN
      ).success
    ).toBe(true);
  });

  it("rejects plaintext tokens", () => {
    expect(
      idCardEncryptedTokenSchema.safeParse(
        TOKEN
      ).success
    ).toBe(false);
  });

  it("rejects oversized envelopes", () => {
    expect(
      idCardEncryptedTokenSchema.safeParse(
        "A".repeat(1025)
      ).success
    ).toBe(false);
  });
});

describe("Verification request schema", () => {
  it("accepts a valid verification request", () => {
    expect(
      idCardVerificationRequestSchema.safeParse({
        token: TOKEN,
      }).success
    ).toBe(true);
  });

  it("rejects client-controlled verification properties", () => {
    expect(
      idCardVerificationRequestSchema.safeParse({
        token: TOKEN,

        status: "ACTIVE",

        verified: true,
      }).success
    ).toBe(false);
  });
});

describe("Stored credential schema", () => {
  const credential = {
    cardId: CARD_ID,

    tokenHash: HASH,

    encryptedToken: ENCRYPTED_TOKEN,

    keyVersion: 1,
  };

  it("accepts a valid credential record", () => {
    expect(
      storedIdCardCredentialSchema.safeParse(
        credential
      ).success
    ).toBe(true);
  });

  it("rejects unsupported key versions", () => {
    expect(
      storedIdCardCredentialSchema.safeParse({
        ...credential,

        keyVersion: 2,
      }).success
    ).toBe(false);
  });

  it("rejects plaintext credential fields", () => {
    expect(
      storedIdCardCredentialSchema.safeParse({
        ...credential,

        token: TOKEN,
      }).success
    ).toBe(false);
  });
});