import {
  describe,
  expect,
  it,
} from "vitest";

import {
  idCardStatusSchema,
  idCardIdSchema,
  idCardListFiltersSchema,
  idCardIssuanceSchema,
  idCardRevocationSchema,
  idCardReissueSchema,
} from "../schemas/id-card.schema";

import {
  ID_CARD_STATUSES,
  ID_CARD_LIMITS,
} from "../constants/id-card.constants";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const PARTICIPANT_ID =
  "22222222-2222-4222-8222-222222222222";

const STATE_ID =
  "33333333-3333-4333-8333-333333333333";

const EDITION_ID =
  "44444444-4444-4444-8444-444444444444";

const REQUEST_ID =
  "55555555-5555-4555-8555-555555555555";

describe("ID card status validation", () => {
  it.each(ID_CARD_STATUSES)(
    "accepts status %s",
    (status) => {
      expect(
        idCardStatusSchema.safeParse(status)
          .success
      ).toBe(true);
    }
  );

  it("rejects unsupported statuses", () => {
    expect(
      idCardStatusSchema.safeParse("VERIFIED")
        .success
    ).toBe(false);
  });
});

describe("ID card identifier validation", () => {
  it("accepts valid card identifiers", () => {
    expect(
      idCardIdSchema.safeParse({
        cardId: CARD_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid card identifiers", () => {
    expect(
      idCardIdSchema.safeParse({
        cardId: "invalid",
      }).success
    ).toBe(false);
  });
});

describe("ID card list filters", () => {
  it("provides default pagination", () => {
    const result =
      idCardListFiltersSchema.parse({});

    expect(result.page).toBe(1);

    expect(result.pageSize).toBe(
      ID_CARD_LIMITS.DEFAULT_PAGE_SIZE
    );
  });

  it("accepts valid state and edition filters", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        stateId: STATE_ID,

        editionId: EDITION_ID,

        status: "ACTIVE",
      }).success
    ).toBe(true);
  });

  it("accepts participant filtering", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        participantId: PARTICIPANT_ID,
      }).success
    ).toBe(true);
  });

  it("rejects excessive page sizes", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        pageSize:
          ID_CARD_LIMITS.MAX_PAGE_SIZE + 1,
      }).success
    ).toBe(false);
  });

  it("rejects invalid page numbers", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        page: 0,
      }).success
    ).toBe(false);
  });

  it("accepts card number searches", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        search: "NPCMS-ID-2027-00000001",
      }).success
    ).toBe(true);
  });

  it("rejects wildcard searches", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        search: "%",
      }).success
    ).toBe(false);
  });

  it("rejects unknown filter properties", () => {
    expect(
      idCardListFiltersSchema.safeParse({
        bypassAuthorization: true,
      }).success
    ).toBe(false);
  });
});

describe("ID card issuance requests", () => {
  const validRequest = {
    participantId: PARTICIPANT_ID,

    requestId: REQUEST_ID,
  };

  it("accepts a valid issuance request", () => {
    expect(
      idCardIssuanceSchema.safeParse(
        validRequest
      ).success
    ).toBe(true);
  });

  it("requires an idempotency request identifier", () => {
    expect(
      idCardIssuanceSchema.safeParse({
        participantId: PARTICIPANT_ID,
      }).success
    ).toBe(false);
  });

  it.each([
    {
      stateId: STATE_ID,
    },

    {
      issuedBy: CARD_ID,
    },

    {
      status: "ACTIVE",
    },

    {
      verificationStatus: "VERIFIED",
    },

    {
      cardNumber: "MANUAL-CARD",
    },

    {
      expiresAt: "2099-01-01",
    },

    {
      qrToken: "client-controlled-token",
    },
  ])(
    "rejects server-controlled properties: %j",
    (properties) => {
      expect(
        idCardIssuanceSchema.safeParse({
          ...validRequest,

          ...properties,
        }).success
      ).toBe(false);
    }
  );
});

describe("ID card revocation requests", () => {
  it("requires a revocation reason", () => {
    expect(
      idCardRevocationSchema.safeParse({
        cardId: CARD_ID,

        reason: "",
      }).success
    ).toBe(false);
  });

  it("rejects whitespace-only reasons", () => {
    expect(
      idCardRevocationSchema.safeParse({
        cardId: CARD_ID,

        reason: "   ",
      }).success
    ).toBe(false);
  });

  it("accepts a valid revocation request", () => {
    expect(
      idCardRevocationSchema.safeParse({
        cardId: CARD_ID,

        reason: "Participant information changed",
      }).success
    ).toBe(true);
  });

  it("rejects excessively long reasons", () => {
    expect(
      idCardRevocationSchema.safeParse({
        cardId: CARD_ID,

        reason: "a".repeat(
          ID_CARD_LIMITS.MAX_REASON_LENGTH + 1
        ),
      }).success
    ).toBe(false);
  });
});

describe("ID card reissuance requests", () => {
  it("accepts valid reissuance requests", () => {
    expect(
      idCardReissueSchema.safeParse({
        cardId: CARD_ID,

        reason: "Replacement required",

        requestId: REQUEST_ID,
      }).success
    ).toBe(true);
  });

  it("rejects client-controlled card versions", () => {
    expect(
      idCardReissueSchema.safeParse({
        cardId: CARD_ID,

        reason: "Replacement required",

        requestId: REQUEST_ID,

        version: 99,
      }).success
    ).toBe(false);
  });
});