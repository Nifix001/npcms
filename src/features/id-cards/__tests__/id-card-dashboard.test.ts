import {
  describe,
  expect,
  it,
} from "vitest";

import {
  idCardDashboardFiltersSchema,
  idCardDashboardSummarySchema,
  idCardDashboardResultSchema,
  idCardDashboardOptionsSchema,
} from "../schemas/id-card-dashboard.schema";

const STATE_ID =
  "11111111-1111-4111-8111-111111111111";

const EDITION_ID =
  "22222222-2222-4222-8222-222222222222";

const CARD_ID =
  "33333333-3333-4333-8333-333333333333";

const PARTICIPANT_ID =
  "44444444-4444-4444-8444-444444444444";

const validSummary = {
  totalCards: 10,

  activeCards: 6,

  revokedCards: 2,

  supersededCards: 1,

  expiredCards: 1,
};

const validCard = {
  cardId: CARD_ID,

  cardNumber:
    "NPCMS-ID-2027-00000001",

  participantId:
    PARTICIPANT_ID,

  registrationId:
    "NPCMS-2027-001",

  participantName:
    "Sample Participant",

  stateId: STATE_ID,

  stateName: "Ondo",

  schoolName:
    "Sample Secondary School",

  editionId: EDITION_ID,

  editionName:
    "National Principal Cup 2027",

  version: 1,

  status: "ACTIVE",

  issuedAt:
    "2027-01-01T10:00:00Z",

  expiresAt:
    "2027-12-31T23:00:00Z",

  invalidatedAt: null,

  invalidationReason: null,
};

describe(
  "ID card dashboard filters",
  () => {
    it("provides pagination defaults", () => {
      expect(
        idCardDashboardFiltersSchema.parse({})
      ).toEqual({
        page: 1,
        pageSize: 20,
      });
    });

    it("accepts valid filters", () => {
      expect(
        idCardDashboardFiltersSchema.safeParse({
          stateId: STATE_ID,

          editionId: EDITION_ID,

          status: "ACTIVE",

          search: "NPCMS",

          page: 2,

          pageSize: 50,
        }).success
      ).toBe(true);
    });

    it.each([
      { page: 0 },

      { page: 10001 },

      { page: 1.5 },

      { pageSize: 101 },

      { pageSize: 0 },

      { status: "INVALID" },

      { stateId: "invalid" },

      { search: "A".repeat(101) },

      { actorId: PARTICIPANT_ID },

      { bypassAuthorization: true },
    ])(
      "rejects invalid filters %j",

      (input) => {
        expect(
          idCardDashboardFiltersSchema
            .safeParse(input)
            .success
        ).toBe(false);
      }
    );
  }
);

describe(
  "ID card dashboard statistics",
  () => {
    it("accepts consistent totals", () => {
      expect(
        idCardDashboardSummarySchema
          .safeParse(validSummary)
          .success
      ).toBe(true);
    });

    it("rejects inconsistent totals", () => {
      expect(
        idCardDashboardSummarySchema
          .safeParse({
            ...validSummary,

            totalCards: 100,
          })
          .success
      ).toBe(false);
    });

    it("rejects negative counts", () => {
      expect(
        idCardDashboardSummarySchema
          .safeParse({
            ...validSummary,

            revokedCards: -1,
          })
          .success
      ).toBe(false);
    });
  }
);

describe(
  "ID card dashboard responses",
  () => {
    const validResult = {
      summary: validSummary,

      cards: [validCard],

      total: 1,

      page: 1,

      pageSize: 20,
    };

    it("accepts valid dashboard data", () => {
      expect(
        idCardDashboardResultSchema
          .safeParse(validResult)
          .success
      ).toBe(true);
    });

    it("accepts empty filtered results", () => {
      expect(
        idCardDashboardResultSchema
          .safeParse({
            ...validResult,

            cards: [],

            total: 0,
          })
          .success
      ).toBe(true);
    });

    it("rejects inconsistent pagination", () => {
      expect(
        idCardDashboardResultSchema
          .safeParse({
            ...validResult,

            total: 0,
          })
          .success
      ).toBe(false);
    });

    it.each([
      { token: "secret" },

      { tokenHash: "secret" },

      { encryptedToken: "secret" },

      { nin: "12345678901" },

      { fingerprint: "private" },
    ])(
      "rejects sensitive response fields %j",

      (extra) => {
        expect(
          idCardDashboardResultSchema
            .safeParse({
              ...validResult,

              cards: [
                {
                  ...validCard,

                  ...extra,
                },
              ],
            })
            .success
        ).toBe(false);
      }
    );
  }
);

describe(
  "ID card dashboard options",
  () => {
    it("accepts authorized options", () => {
      expect(
        idCardDashboardOptionsSchema
          .safeParse({
            states: [
              {
                id: STATE_ID,

                name: "Ondo",
              },
            ],

            editions: [
              {
                id: EDITION_ID,

                name: "NPC 2027",

                year: 2027,
              },
            ],
          })
          .success
      ).toBe(true);
    });
  }
);