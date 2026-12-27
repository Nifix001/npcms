import {
  describe,
  expect,
  it,
} from "vitest";

import {
  extractPublicVerificationToken,
} from "../utils/public-verification-token";

import {
  publicVerificationRequestSchema,
  publicVerificationResponseSchema,
  publicVerificationRateLimitSchema,
} from "../schemas/public-verification.schema";

const TOKEN =
  `v1.${"A".repeat(43)}`;

describe(
  "Public QR token extraction",
  () => {
    it("extracts a valid token", () => {
      expect(
        extractPublicVerificationToken(
          `#${TOKEN}`
        )
      ).toEqual({
        status: "READY",

        token: TOKEN,
      });
    });

    it.each(["", "#"])(
      "handles missing credentials",

      (fragment) => {
        expect(
          extractPublicVerificationToken(
            fragment
          )
        ).toEqual({
          status: "MISSING_TOKEN",
        });
      }
    );

    it.each([
      "#invalid-token",

      "#v2.invalid",

      "#v1.short",

      "#v1.",

      TOKEN,

      `#${TOKEN}?admin=true`,

      `#${TOKEN}/extra`,

      `#${"A".repeat(1000)}`,
    ])(
      "rejects malformed fragments",

      (fragment) => {
        expect(
          extractPublicVerificationToken(
            fragment
          )
        ).toEqual({
          status: "INVALID",
        });
      }
    );
  }
);

describe(
  "Public verification request",
  () => {
    it("accepts an opaque token", () => {
      expect(
        publicVerificationRequestSchema.safeParse({
          token: TOKEN,
        }).success
      ).toBe(true);
    });

    it("rejects missing tokens", () => {
      expect(
        publicVerificationRequestSchema.safeParse(
          {}
        ).success
      ).toBe(false);
    });

    it.each([
      { bypassEligibility: true },

      { role: "SUPER_ADMIN" },

      { includePersonalData: true },

      { includePhotograph: true },

      { stateId: "fake-state" },
    ])(
      "rejects additional properties %j",

      (extra) => {
        expect(
          publicVerificationRequestSchema.safeParse({
            token: TOKEN,

            ...extra,
          }).success
        ).toBe(false);
      }
    );
  }
);

describe(
  "Public verification responses",
  () => {
    it("accepts valid responses", () => {
      expect(
        publicVerificationResponseSchema.safeParse({
          status: "VALID",

          valid: true,

          message: "Valid card.",

          checkedAt:
            new Date().toISOString(),
        }).success
      ).toBe(true);
    });

    it("accepts invalid responses", () => {
      expect(
        publicVerificationResponseSchema.safeParse({
          status: "INVALID",

          valid: false,

          message:
            "Card not verified.",
        }).success
      ).toBe(true);
    });

    it("rejects inconsistent statuses", () => {
      expect(
        publicVerificationResponseSchema.safeParse({
          status: "INVALID",

          valid: true,

          message:
            "Invalid response.",
        }).success
      ).toBe(false);
    });

    it("requires rate limit retry delays", () => {
      expect(
        publicVerificationResponseSchema.safeParse({
          status: "RATE_LIMITED",

          valid: false,

          message:
            "Too many requests.",
        }).success
      ).toBe(false);
    });

    it("accepts rate limit responses", () => {
      expect(
        publicVerificationResponseSchema.safeParse({
          status: "RATE_LIMITED",

          valid: false,

          message:
            "Too many requests.",

          retryAfter: 30,
        }).success
      ).toBe(true);
    });

    it.each([
      { participantName: "Sample" },

      { nin: "12345678901" },

      { photograph: "private-url" },

      { biometricStatus: "ENROLLED" },

      { dateOfBirth: "2010-01-01" },
    ])(
      "rejects personal information %j",

      (extra) => {
        expect(
          publicVerificationResponseSchema.safeParse({
            status: "VALID",

            valid: true,

            message: "Valid card.",

            ...extra,
          }).success
        ).toBe(false);
      }
    );
  }
);

describe(
  "Public verification rate limits",
  () => {
    it("accepts allowed requests", () => {
      expect(
        publicVerificationRateLimitSchema.safeParse({
          allowed: true,

          retryAfter: 0,
        }).success
      ).toBe(true);
    });

    it("accepts blocked requests", () => {
      expect(
        publicVerificationRateLimitSchema.safeParse({
          allowed: false,

          retryAfter: 60,
        }).success
      ).toBe(true);
    });

    it("rejects inconsistent allowed responses", () => {
      expect(
        publicVerificationRateLimitSchema.safeParse({
          allowed: true,

          retryAfter: 30,
        }).success
      ).toBe(false);
    });

    it("rejects blocked responses without a delay", () => {
      expect(
        publicVerificationRateLimitSchema.safeParse({
          allowed: false,

          retryAfter: 0,
        }).success
      ).toBe(false);
    });

    it("rejects excessive retry delays", () => {
      expect(
        publicVerificationRateLimitSchema.safeParse({
          allowed: false,

          retryAfter: 120,
        }).success
      ).toBe(false);
    });
  }
);