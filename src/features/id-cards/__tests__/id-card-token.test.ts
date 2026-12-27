import {
  describe,
  expect,
  it,
  beforeEach,
  afterEach,
  vi,
} from "vitest";

import {
  randomBytes,
} from "node:crypto";

import {
  generateIdCardToken,
  hashIdCardToken,
  encryptIdCardToken,
  decryptIdCardToken,
  compareIdCardTokenHash,
  generateIdCardCredential,
} from "../utils/id-card-token";

import {
  createIdCardVerificationUrl,
} from "../utils/id-card-verification-url";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const OTHER_CARD_ID =
  "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.stubEnv(
    "NPCMS_ID_CARD_ENCRYPTION_KEY",

    randomBytes(32).toString("hex")
  );

  vi.stubEnv(
    "NPCMS_PUBLIC_APP_URL",

    "https://npcms.example.com"
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ID card token generation", () => {
  it("generates a versioned token", () => {
    const token =
      generateIdCardToken();

    expect(token).toMatch(
      /^v1\.[A-Za-z0-9_-]{43}$/
    );

    expect(token).toHaveLength(46);
  });

  it("generates unique random tokens", () => {
    const tokens = Array.from(
      { length: 1000 },

      () => generateIdCardToken()
    );

    expect(
      new Set(tokens).size
    ).toBe(1000);
  });

  it("produces a SHA-256 digest", () => {
    const token =
      generateIdCardToken();

    expect(
      hashIdCardToken(token)
    ).toMatch(/^[a-f0-9]{64}$/);
  });

  it("hashes identical tokens consistently", () => {
    const token =
      generateIdCardToken();

    expect(
      hashIdCardToken(token)
    ).toBe(
      hashIdCardToken(token)
    );
  });

  it("rejects invalid token formats", () => {
    expect(() =>
      hashIdCardToken("invalid")
    ).toThrow();
  });

  it("rejects non-canonical token encodings", () => {
    const token =
      generateIdCardToken();

    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

    const lastIndex =
      alphabet.indexOf(
        token[token.length - 1]
      );

    const invalidToken =
      token.slice(0, -1) +
      alphabet[lastIndex + 1];

    expect(() =>
      hashIdCardToken(invalidToken)
    ).toThrow();
  });
});

describe("ID card credential encryption", () => {
  it("encrypts and decrypts tokens", () => {
    const token =
      generateIdCardToken();

    const encrypted =
      encryptIdCardToken(
        CARD_ID,
        token
      );

    expect(encrypted).not.toBe(token);

    expect(
      decryptIdCardToken(
        CARD_ID,
        encrypted,
        1
      )
    ).toBe(token);
  });

  it("uses a fresh encryption IV", () => {
    const token =
      generateIdCardToken();

    const first =
      encryptIdCardToken(
        CARD_ID,
        token
      );

    const second =
      encryptIdCardToken(
        CARD_ID,
        token
      );

    expect(first).not.toBe(second);
  });

  it("rejects a credential assigned to another card", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    expect(() =>
      decryptIdCardToken(
        OTHER_CARD_ID,

        credential.encryptedToken,

        credential.keyVersion
      )
    ).toThrow();
  });

  it("rejects tampered ciphertext", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    const [
      version,
      iv,
      tag,
      ciphertext,
    ] = credential.encryptedToken.split(".");

    const modified = Buffer.from(
      ciphertext,
      "base64url"
    );

    modified[0] ^= 1;

    const tampered = [
      version,

      iv,

      tag,

      modified.toString("base64url"),
    ].join(".");

    expect(() =>
      decryptIdCardToken(
        CARD_ID,
        tampered,
        1
      )
    ).toThrow();
  });

  it("rejects an incorrect encryption key", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    vi.stubEnv(
      "NPCMS_ID_CARD_ENCRYPTION_KEY",

      randomBytes(32).toString("hex")
    );

    expect(() =>
      decryptIdCardToken(
        CARD_ID,

        credential.encryptedToken,

        1
      )
    ).toThrow();
  });

  it("rejects unsupported key versions", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    expect(() =>
      decryptIdCardToken(
        CARD_ID,

        credential.encryptedToken,

        99
      )
    ).toThrow();
  });

  it("rejects a missing encryption key", () => {
    vi.stubEnv(
      "NPCMS_ID_CARD_ENCRYPTION_KEY",

      ""
    );

    expect(() =>
      generateIdCardCredential(
        CARD_ID
      )
    ).toThrow();
  });
});

describe("ID card credential integrity", () => {
  it("accepts matching token hashes", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    expect(
      compareIdCardTokenHash(
        credential.token,

        credential.tokenHash
      )
    ).toBe(true);
  });

  it("rejects nonmatching token hashes", () => {
    const credential =
      generateIdCardCredential(
        CARD_ID
      );

    expect(
      compareIdCardTokenHash(
        generateIdCardToken(),

        credential.tokenHash
      )
    ).toBe(false);
  });

  it("rejects malformed hashes", () => {
    expect(
      compareIdCardTokenHash(
        generateIdCardToken(),

        "invalid-hash"
      )
    ).toBe(false);
  });
});

describe("ID card verification URLs", () => {
  it("places the token in a URL fragment", () => {
    const token =
      generateIdCardToken();

    const result = new URL(
      createIdCardVerificationUrl(
        token
      )
    );

    expect(result.origin).toBe(
      "https://npcms.example.com"
    );

    expect(result.pathname).toBe(
      "/verify/card"
    );

    expect(result.hash).toBe(
      `#${token}`
    );

    expect(result.search).toBe("");
  });

  it("rejects insecure production origins", () => {
    vi.stubEnv(
      "NODE_ENV",
      "production"
    );

    vi.stubEnv(
      "NPCMS_PUBLIC_APP_URL",

      "http://npcms.example.com"
    );

    expect(() =>
      createIdCardVerificationUrl(
        generateIdCardToken()
      )
    ).toThrow();
  });

  it("rejects origins containing credentials", () => {
    vi.stubEnv(
      "NPCMS_PUBLIC_APP_URL",

      "https://user:password@npcms.example.com"
    );

    expect(() =>
      createIdCardVerificationUrl(
        generateIdCardToken()
      )
    ).toThrow();
  });

  it("rejects origins containing arbitrary paths", () => {
    vi.stubEnv(
      "NPCMS_PUBLIC_APP_URL",

      "https://npcms.example.com/other"
    );

    expect(() =>
      createIdCardVerificationUrl(
        generateIdCardToken()
      )
    ).toThrow();
  });
});