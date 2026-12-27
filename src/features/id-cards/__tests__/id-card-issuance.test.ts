import {
  describe,
  expect,
  it,
} from "vitest";

import {
  idCardIssuanceSchema,
} from "../schemas/id-card.schema";

import {
  idCardEligibilityRequestSchema,
  idCardEligibilitySchema,
  idCardIssuanceResultSchema,
} from "../schemas/id-card-issuance.schema";

import {
  ID_CARD_ELIGIBILITY_CHECKS,
} from "../constants/id-card-issuance.constants";

const PARTICIPANT_ID =
  "11111111-1111-4111-8111-111111111111";

const STATE_ID =
  "22222222-2222-4222-8222-222222222222";

const EDITION_ID =
  "33333333-3333-4333-8333-333333333333";

const CARD_ID =
  "44444444-4444-4444-8444-444444444444";

const REQUEST_ID =
  "55555555-5555-4555-8555-555555555555";

const validEligibility = {
  participantId: PARTICIPANT_ID,

  stateId: STATE_ID,

  editionId: EDITION_ID,

  eligible: true,

  checks: {
    registrationActive: true,

    verified: true,

    passportPhoto: true,

    signedRegistrationForm: true,

    biometrics: true,

    sportsRegistration: true,

    editionValid: true,
  },

  biometricBasis: "HARDWARE",

  existingCardId: null,

  expiresAt:
    "2028-01-01T00:00:00+01:00",
};

describe("ID card eligibility requests", () => {
  it("accepts a valid participant ID", () => {
    expect(
      idCardEligibilityRequestSchema.safeParse({
        participantId: PARTICIPANT_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid participant IDs", () => {
    expect(
      idCardEligibilityRequestSchema.safeParse({
        participantId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-controlled eligibility", () => {
    expect(
      idCardEligibilityRequestSchema.safeParse({
        participantId: PARTICIPANT_ID,

        eligible: true,
      }).success
    ).toBe(false);
  });
});

describe("Participant eligibility", () => {
  it("accepts completed eligibility", () => {
    expect(
      idCardEligibilitySchema.safeParse(
        validEligibility
      ).success
    ).toBe(true);
  });

  it.each(ID_CARD_ELIGIBILITY_CHECKS)(
    "rejects inconsistent eligibility when %s fails",

    (check) => {
      const checks = {
        ...validEligibility.checks,

        [check]: false,
      };

      expect(
        idCardEligibilitySchema.safeParse({
          ...validEligibility,

          checks,

          eligible: true,

          biometricBasis:
            check === "biometrics"
              ? "INCOMPLETE"
              : "HARDWARE",
        }).success
      ).toBe(false);
    }
  );

  it("accepts a correctly reported ineligible participant", () => {
    expect(
      idCardEligibilitySchema.safeParse({
        ...validEligibility,

        eligible: false,

        checks: {
          ...validEligibility.checks,

          verified: false,
        },
      }).success
    ).toBe(true);
  });

  it("accepts an approved exemption", () => {
    expect(
      idCardEligibilitySchema.safeParse({
        ...validEligibility,

        biometricBasis:
          "APPROVED_EXEMPTION",
      }).success
    ).toBe(true);
  });

  it("rejects simulated biometric eligibility", () => {
    expect(
      idCardEligibilitySchema.safeParse({
        ...validEligibility,

        biometricBasis: "SIMULATED",
      }).success
    ).toBe(false);
  });

  it("rejects inconsistent biometric eligibility", () => {
    expect(
      idCardEligibilitySchema.safeParse({
        ...validEligibility,

        biometricBasis: "INCOMPLETE",
      }).success
    ).toBe(false);
  });

  it("accepts an existing card identifier", () => {
    expect(
      idCardEligibilitySchema.safeParse({
        ...validEligibility,

        existingCardId: CARD_ID,
      }).success
    ).toBe(true);
  });
});

describe("ID card issuance requests", () => {
  const request = {
    participantId: PARTICIPANT_ID,

    requestId: REQUEST_ID,
  };

  it("accepts valid requests", () => {
    expect(
      idCardIssuanceSchema.safeParse(
        request
      ).success
    ).toBe(true);
  });

  it("requires an idempotency identifier", () => {
    expect(
      idCardIssuanceSchema.safeParse({
        participantId: PARTICIPANT_ID,
      }).success
    ).toBe(false);
  });

  it.each([
    { cardId: CARD_ID },

    { stateId: STATE_ID },

    { eligible: true },

    { tokenHash: "a".repeat(64) },

    { issuedBy: CARD_ID },

    { biometricBasis: "HARDWARE" },

    { forceIssue: true },
  ])(
    "rejects unauthorized issuance properties %j",

    (extra) => {
      expect(
        idCardIssuanceSchema.safeParse({
          ...request,

          ...extra,
        }).success
      ).toBe(false);
    }
  );
});

describe("ID card issuance results", () => {
  const result = {
    cardId: CARD_ID,

    participantId: PARTICIPANT_ID,

    cardNumber:
      "NPCMS-ID-2027-00000001",

    version: 1,

    status: "ACTIVE",

    issuedAt:
      "2027-01-01T10:00:00+01:00",

    expiresAt:
      "2028-01-01T00:00:00+01:00",

    reused: false,
  };

  it("accepts successful issuance", () => {
    expect(
      idCardIssuanceResultSchema.safeParse(
        result
      ).success
    ).toBe(true);
  });

  it("accepts reuse of an existing card", () => {
    expect(
      idCardIssuanceResultSchema.safeParse({
        ...result,

        reused: true,
      }).success
    ).toBe(true);
  });

  it("rejects invalidated cards", () => {
    expect(
      idCardIssuanceResultSchema.safeParse({
        ...result,

        status: "REVOKED",
      }).success
    ).toBe(false);
  });

  it("rejects invalid expiration dates", () => {
    expect(
      idCardIssuanceResultSchema.safeParse({
        ...result,

        expiresAt:
          "2026-01-01T00:00:00+01:00",
      }).success
    ).toBe(false);
  });

  it("rejects accidental QR credential disclosure", () => {
    expect(
      idCardIssuanceResultSchema.safeParse({
        ...result,

        token: `v1.${"A".repeat(43)}`,
      }).success
    ).toBe(false);
  });

  it("rejects accidental encryption data disclosure", () => {
    expect(
      idCardIssuanceResultSchema.safeParse({
        ...result,

        encryptedToken: "secret",
      }).success
    ).toBe(false);
  });
});