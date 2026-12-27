import {
  describe,
  expect,
  it,
} from "vitest";

import {
  PDFDocument,
} from "pdf-lib";

import {
  idCardPrintRequestSchema,
} from "../schemas/id-card-print.schema";

import {
  mmToPoints,
  CARD_WIDTH,
  CARD_HEIGHT,
  A4_WIDTH,
  A4_HEIGHT,
  getA4CardPositions,
  createIdCardPdfFileName,
} from "../utils/id-card-print-layout";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

describe("ID card print requests", () => {
  it.each(["CR80", "A4"])(
    "accepts %s print requests",

    (format) => {
      expect(
        idCardPrintRequestSchema.safeParse({
          cardId: CARD_ID,

          format,
        }).success
      ).toBe(true);
    }
  );

  it("rejects invalid card IDs", () => {
    expect(
      idCardPrintRequestSchema.safeParse({
        cardId: "invalid",

        format: "A4",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported formats", () => {
    expect(
      idCardPrintRequestSchema.safeParse({
        cardId: CARD_ID,

        format: "CUSTOM",
      }).success
    ).toBe(false);
  });

  it.each([
    { stateId: CARD_ID },

    { participantId: CARD_ID },

    { actorId: CARD_ID },

    { participantName: "Fake name" },

    { qrCodeDataUrl: "fake-image" },

    { forcePrint: true },

    { width: 100 },

    { height: 100 },
  ])(
    "rejects client-controlled properties %j",

    (extra) => {
      expect(
        idCardPrintRequestSchema.safeParse({
          cardId: CARD_ID,

          format: "A4",

          ...extra,
        }).success
      ).toBe(false);
    }
  );
});

describe("PDF measurement conversion", () => {
  it("converts one inch to 72 points", () => {
    expect(
      mmToPoints(25.4)
    ).toBeCloseTo(72, 8);
  });

  it("preserves the CR80 width", () => {
    expect(
      CARD_WIDTH
    ).toBeCloseTo(
      242.645669,
      5
    );
  });

  it("preserves the CR80 height", () => {
    expect(
      CARD_HEIGHT
    ).toBeCloseTo(
      153.01417322834646,
      5
    );
  });

  it("preserves the A4 dimensions", () => {
    expect(
      A4_WIDTH
    ).toBeCloseTo(
      595.27559,
      4
    );

    expect(
      A4_HEIGHT
    ).toBeCloseTo(
      841.88976,
      4
    );
  });

  it.each([
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])(
    "rejects invalid measurement %s",

    (value) => {
      expect(() =>
        mmToPoints(value)
      ).toThrow();
    }
  );
});

describe("A4 print layout", () => {
  const positions =
    getA4CardPositions();

  it("preserves actual card dimensions", () => {
    for (const position of [
      positions.front,
      positions.back,
    ]) {
      expect(
        position.width
      ).toBe(CARD_WIDTH);

      expect(
        position.height
      ).toBe(CARD_HEIGHT);
    }
  });

  it("keeps both cards within the page", () => {
    for (const position of [
      positions.front,
      positions.back,
    ]) {
      expect(
        position.x
      ).toBeGreaterThan(0);

      expect(
        position.y
      ).toBeGreaterThan(0);

      expect(
        position.x +
        position.width
      ).toBeLessThan(A4_WIDTH);

      expect(
        position.y +
        position.height
      ).toBeLessThan(A4_HEIGHT);
    }
  });

  it("prevents front and back overlap", () => {
    expect(
      positions.front.y
    ).toBeGreaterThan(
      positions.back.y +
      positions.back.height
    );
  });
});

describe("PDF filenames", () => {
  it("generates the CR80 filename", () => {
    expect(
      createIdCardPdfFileName(
        "NPCMS-ID-2027-00000001",
        "CR80"
      )
    ).toBe(
      "NPCMS-ID-2027-00000001-CR80.pdf"
    );
  });

  it("generates the A4 filename", () => {
    expect(
      createIdCardPdfFileName(
        "NPCMS-ID-2027-00000001",
        "A4"
      )
    ).toBe(
      "NPCMS-ID-2027-00000001-A4.pdf"
    );
  });

  it("removes unsafe filename characters", () => {
    const filename =
      createIdCardPdfFileName(
        "../../unsafe\r\nname",
        "A4"
      );

    expect(filename).not.toMatch(
      /[\\/\r\n]/
    );
  });
});

describe("PDF page dimensions", () => {
  it("preserves CR80 page dimensions after serialization", async () => {
    const pdf =
      await PDFDocument.create();

    pdf.addPage([
      CARD_WIDTH,
      CARD_HEIGHT,
    ]);

    pdf.addPage([
      CARD_WIDTH,
      CARD_HEIGHT,
    ]);

    const bytes = await pdf.save();

    const restored =
      await PDFDocument.load(bytes);

    expect(
      restored.getPageCount()
    ).toBe(2);

    for (const page of restored.getPages()) {
      expect(
        page.getWidth()
      ).toBeCloseTo(
        CARD_WIDTH,
        5
      );

      expect(
        page.getHeight()
      ).toBeCloseTo(
        CARD_HEIGHT,
        5
      );
    }
  });

  it("preserves A4 page dimensions after serialization", async () => {
    const pdf =
      await PDFDocument.create();

    pdf.addPage([
      A4_WIDTH,
      A4_HEIGHT,
    ]);

    const restored =
      await PDFDocument.load(
        await pdf.save()
      );

    expect(
      restored.getPageCount()
    ).toBe(1);

    expect(
      restored.getPage(0).getWidth()
    ).toBeCloseTo(A4_WIDTH, 5);

    expect(
      restored.getPage(0).getHeight()
    ).toBeCloseTo(A4_HEIGHT, 5);
  });
});