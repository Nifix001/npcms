import {
  describe,
  expect,
  it,
} from "vitest";

import {
  idCardReissuanceRequestSchema,
  idCardReissuanceResultSchema,
  participantIdCardLifecycleSchema,
} from "../schemas/id-card-lifecycle.schema";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const NEW_CARD_ID =
  "22222222-2222-4222-8222-222222222222";

const PARTICIPANT_ID =
  "33333333-3333-4333-8333-333333333333";

const REQUEST_ID =
  "44444444-4444-4444-8444-444444444444";

const STATE_ID =
  "55555555-5555-4555-8555-555555555555";

const EDITION_ID =
  "66666666-6666-4666-8666-666666666666";

const ADMIN_ID =
  "77777777-7777-4777-8777-777777777777";

const validRequest = {
  cardId: CARD_ID,

  requestId: REQUEST_ID,

  reason: "Lost card",
};

const validResult = {
  cardId: NEW_CARD_ID,

  cardNumber:
    "NPCMS-ID-2027-00000002",

  participantId:
    PARTICIPANT_ID,

  previousCardId:
    CARD_ID,

  version: 2,

  status: "ACTIVE",

  issuedAt:
    "2027-02-01T10:00:00Z",

  expiresAt:
    "2027-12-31T23:00:00Z",

  reused: false,
};

const activeCard = {
  cardId: NEW_CARD_ID,

  cardNumber:
    "NPCMS-ID-2027-00000002",

  version: 2,

  status: "ACTIVE",

  issuedAt:
    "2027-02-01T10:00:00Z",

  expiresAt:
    "2027-12-31T23:00:00Z",

  issuedBy: ADMIN_ID,

  invalidatedAt: null,

  invalidatedBy: null,

  invalidationReason: null,

  previousCardId: CARD_ID,

  replacementReason: "Lost card",

  events: [],
};

const oldCard = {
  ...activeCard,

  cardId: CARD_ID,

  cardNumber:
    "NPCMS-ID-2027-00000001",

  version: 1,

  status: "SUPERSEDED",

  previousCardId: null,

  replacementReason: null,

  invalidatedAt:
    "2027-02-01T10:00:00Z",

  invalidatedBy: ADMIN_ID,

  invalidationReason:
    "Lost card",
};

const validLifecycle = {
  participantId:
    PARTICIPANT_ID,

  stateId:
    STATE_ID,

  editionId:
    EDITION_ID,

  totalCards: 2,

  cards: [
    activeCard,
    oldCard,
  ],
};

describe(
  "ID card replacement request",
  () => {
    it("accepts valid requests", () => {
      expect(
        idCardReissuanceRequestSchema
          .safeParse(validRequest)
          .success
      ).toBe(true);
    });

    it("requires a reason", () => {
      expect(
        idCardReissuanceRequestSchema
          .safeParse({
            ...validRequest,

            reason: "",
          })
          .success
      ).toBe(false);
    });

    it("rejects whitespace-only reasons", () => {
      expect(
        idCardReissuanceRequestSchema
          .safeParse({
            ...validRequest,

            reason: "   ",
          })
          .success
      ).toBe(false);
    });

    it("rejects excessive reasons", () => {
      expect(
        idCardReissuanceRequestSchema
          .safeParse({
            ...validRequest,

            reason:
              "A".repeat(501),
          })
          .success
      ).toBe(false);
    });

    it("requires a valid request UUID", () => {
      expect(
        idCardReissuanceRequestSchema
          .safeParse({
            ...validRequest,

            requestId: "invalid",
          })
          .success
      ).toBe(false);
    });

    it.each([
      { actorId: ADMIN_ID },

      { bypassEligibility: true },

      { status: "ACTIVE" },

      { tokenHash: "fake" },

      { version: 100 },
    ])(
      "rejects unauthorized properties %j",

      (extra) => {
        expect(
          idCardReissuanceRequestSchema
            .safeParse({
              ...validRequest,
              ...extra,
            })
            .success
        ).toBe(false);
      }
    );
  }
);

describe(
  "ID card replacement result",
  () => {
    it("accepts valid replacement results", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse(validResult)
          .success
      ).toBe(true);
    });

    it("accepts recovered requests", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            reused: true,
          })
          .success
      ).toBe(true);
    });

    it("rejects reused card identifiers", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            cardId: CARD_ID,
          })
          .success
      ).toBe(false);
    });

    it("rejects version one replacements", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            version: 1,
          })
          .success
      ).toBe(false);
    });

    it("rejects terminal replacement status", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            status: "REVOKED",
          })
          .success
      ).toBe(false);
    });

    it("rejects invalid validity periods", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            expiresAt:
              "2027-01-01T00:00:00Z",
          })
          .success
      ).toBe(false);
    });

    it("rejects exposed QR credentials", () => {
      expect(
        idCardReissuanceResultSchema
          .safeParse({
            ...validResult,

            token: "secret-token",
          })
          .success
      ).toBe(false);
    });
  }
);

describe(
  "Participant card lifecycle",
  () => {
    it("accepts valid card history", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse(validLifecycle)
          .success
      ).toBe(true);
    });

    it("accepts empty history", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse({
            ...validLifecycle,

            totalCards: 0,

            cards: [],
          })
          .success
      ).toBe(true);
    });

    it("rejects multiple active cards", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse({
            ...validLifecycle,

            cards: [
              activeCard,

              {
                ...oldCard,

                status: "ACTIVE",
              },
            ],
          })
          .success
      ).toBe(false);
    });

    it("rejects duplicate versions", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse({
            ...validLifecycle,

            cards: [
              activeCard,

              {
                ...oldCard,

                version: 2,
              },
            ],
          })
          .success
      ).toBe(false);
    });

    it("rejects inconsistent card counts", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse({
            ...validLifecycle,

            totalCards: 1,
          })
          .success
      ).toBe(false);
    });

    it("rejects credential data in history", () => {
      expect(
        participantIdCardLifecycleSchema
          .safeParse({
            ...validLifecycle,

            cards: [
              {
                ...activeCard,

                encryptedToken:
                  "private-credential",
              },

              oldCard,
            ],
          })
          .success
      ).toBe(false);
    });
  }
);