import {
  describe,
  expect,
  it,
} from "vitest";

import QRCode from "qrcode";

import {
  idCardRenderRequestSchema,
  idCardRenderDataSchema,
} from "../schemas/id-card-render.schema";

import {
  formatIdCardParticipantName,
  formatIdCardSports,
  formatIdCardDate,
  formatIdCardValidUntil,
  formatIdCardVersion,
  getIdCardNameFontSize,
  getIdCardSchoolFontSize,
} from "../utils/id-card-formatters";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const PARTICIPANT_ID =
  "22222222-2222-4222-8222-222222222222";

const validRenderData = {
  cardId: CARD_ID,

  cardNumber:
    "NPCMS-ID-2027-00000001",

  participantId: PARTICIPANT_ID,

  registrationId:
    "NPCMS-2027-00001",

  participantName:
    "SAMPLE PARTICIPANT",

  schoolName:
    "Sample Secondary School",

  stateName: "Ondo",

  sports: [
    "Football",
    "Athletics",
  ],

  editionName:
    "National Principal Cup 2027",

  editionYear: 2027,

  // Schema fixtures only.
  // These are not complete image files.
  passportDataUrl:
    "data:image/jpeg;base64,AAAA",

  qrCodeDataUrl:
    "data:image/png;base64,AAAA",

  version: 1,

  issuedAt:
    "2027-01-15T10:00:00+01:00",

  expiresAt:
    "2028-01-01T00:00:00+01:00",

  status: "ACTIVE",
};

describe("ID card rendering requests", () => {
  it("accepts a valid card ID", () => {
    expect(
      idCardRenderRequestSchema.safeParse({
        cardId: CARD_ID,
      }).success
    ).toBe(true);
  });

  it("rejects invalid card identifiers", () => {
    expect(
      idCardRenderRequestSchema.safeParse({
        cardId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-controlled card details", () => {
    expect(
      idCardRenderRequestSchema.safeParse({
        cardId: CARD_ID,
        participantName: "Fake participant",
      }).success
    ).toBe(false);
  });
});

describe("ID card rendering data", () => {
  it("accepts approved card fields", () => {
    expect(
      idCardRenderDataSchema.safeParse(
        validRenderData
      ).success
    ).toBe(true);
  });

  it("rejects revoked cards", () => {
    expect(
      idCardRenderDataSchema.safeParse({
        ...validRenderData,
        status: "REVOKED",
      }).success
    ).toBe(false);
  });

  it("rejects cards without sports", () => {
    expect(
      idCardRenderDataSchema.safeParse({
        ...validRenderData,
        sports: [],
      }).success
    ).toBe(false);
  });

  it("rejects external passport URLs", () => {
    expect(
      idCardRenderDataSchema.safeParse({
        ...validRenderData,

        passportDataUrl:
          "https://example.com/photo.jpg",
      }).success
    ).toBe(false);
  });

  it("rejects SVG image payloads", () => {
    expect(
      idCardRenderDataSchema.safeParse({
        ...validRenderData,

        passportDataUrl:
          "data:image/svg+xml;base64,AAAA",
      }).success
    ).toBe(false);
  });

  it.each([
    { nin: "12345678901" },

    { token: "secret-token" },

    { tokenHash: "secret-hash" },

    { encryptedToken: "encrypted-value" },

    { storagePath: "private/photo.jpg" },

    { biometricData: "fingerprint-data" },
  ])(
    "rejects sensitive fields %j",

    (extra) => {
      expect(
        idCardRenderDataSchema.safeParse({
          ...validRenderData,
          ...extra,
        }).success
      ).toBe(false);
    }
  );
});

describe("ID card participant formatting", () => {
  it("formats participant names", () => {
    expect(
      formatIdCardParticipantName(
        "Adeyemi",
        "Samuel",
        "Tunde"
      )
    ).toBe("ADEYEMI SAMUEL TUNDE");
  });

  it("handles missing other names", () => {
    expect(
      formatIdCardParticipantName(
        "Adeyemi",
        "Samuel",
        null
      )
    ).toBe("ADEYEMI SAMUEL");
  });

  it("normalizes whitespace", () => {
    expect(
      formatIdCardParticipantName(
        "  Adeyemi ",
        " Samuel  ",
        " Tunde "
      )
    ).toBe("ADEYEMI SAMUEL TUNDE");
  });

  it("removes duplicate sport names", () => {
    expect(
      formatIdCardSports([
        "Football",
        "Athletics",
        "Football",
      ])
    ).toBe("Athletics / Football");
  });

  it("reduces font size for long names", () => {
    expect(
      getIdCardNameFontSize(
        "A".repeat(80)
      )
    ).toBeLessThan(
      getIdCardNameFontSize(
        "SHORT NAME"
      )
    );
  });

  it("reduces font size for long school names", () => {
    expect(
      getIdCardSchoolFontSize(
        "A".repeat(90)
      )
    ).toBeLessThan(
      getIdCardSchoolFontSize(
        "Short School"
      )
    );
  });
});

describe("ID card dates and versions", () => {
  it("formats issuance dates", () => {
    expect(
      formatIdCardDate(
        "2027-01-15T10:00:00+01:00"
      )
    ).toBe("15 Jan 2027");
  });

  it("displays the final valid calendar day", () => {
    expect(
      formatIdCardValidUntil(
        "2028-01-01T00:00:00+01:00"
      )
    ).toBe("31 Dec 2027");
  });

  it("rejects invalid dates", () => {
    expect(() =>
      formatIdCardDate("invalid")
    ).toThrow();
  });

  it("formats card versions", () => {
    expect(
      formatIdCardVersion(1)
    ).toBe("01");

    expect(
      formatIdCardVersion(12)
    ).toBe("12");
  });
});

describe("QR image generation", () => {
  it("generates a PNG QR image", async () => {
    const url =
      "https://npcms.example.com/verify/card#v1." +
      "A".repeat(43);

    const image =
      await QRCode.toDataURL(url, {
        width: 600,
        margin: 4,
        errorCorrectionLevel: "M",
      });

    expect(image).toMatch(
      /^data:image\/png;base64,/
    );

    const encoded = image.split(",")[1];

    const bytes = Buffer.from(
      encoded,
      "base64"
    );

    expect(
      bytes.subarray(0, 8).toString("hex")
    ).toBe("89504e470d0a1a0a");
  });
});