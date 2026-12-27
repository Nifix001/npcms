import {
  describe,
  expect,
  it,
} from "vitest";

import {
  bulkIdCardPrintRequestSchema,
  bulkIdCardCandidateFiltersSchema,
  bulkIdCardSelectionSchema,
} from "../schemas/bulk-id-card.schema";

import {
  chunkItems,
  getBulkA4CardPosition,
  getBulkPrintPageCount,
  createBulkIdCardFileName,
} from "../utils/bulk-id-card-layout";

import {
  A4_WIDTH,
  A4_HEIGHT,
  CARD_WIDTH,
  CARD_HEIGHT,
} from "../utils/id-card-print-layout";

const CARD_ID =
  "11111111-1111-4111-8111-111111111111";

const SECOND_CARD_ID =
  "22222222-2222-4222-8222-222222222222";

describe("Bulk print validation", () => {
  it.each(["A4", "CR80"])(
    "accepts %s format",

    (format) => {
      expect(
        bulkIdCardPrintRequestSchema.safeParse({
          cardIds: [
            CARD_ID,
            SECOND_CARD_ID,
          ],

          format,
        }).success
      ).toBe(true);
    }
  );

  it("rejects duplicate card IDs", () => {
    expect(
      bulkIdCardPrintRequestSchema.safeParse({
        cardIds: [
          CARD_ID,
          CARD_ID,
        ],

        format: "A4",
      }).success
    ).toBe(false);
  });

  it("rejects empty card selections", () => {
    expect(
      bulkIdCardPrintRequestSchema.safeParse({
        cardIds: [],

        format: "A4",
      }).success
    ).toBe(false);
  });

  it("rejects more than eight cards per PDF", () => {
    const cardIds =
      Array.from(
        { length: 9 },

        (_, index) =>
          `11111111-1111-4111-8111-${String(
            index + 1
          ).padStart(12, "0")}`
      );

    expect(
      bulkIdCardPrintRequestSchema.safeParse({
        cardIds,

        format: "A4",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported print formats", () => {
    expect(
      bulkIdCardPrintRequestSchema.safeParse({
        cardIds: [CARD_ID],

        format: "CUSTOM",
      }).success
    ).toBe(false);
  });

  it.each([
    { actorId: CARD_ID },

    { stateId: CARD_ID },

    { forcePrint: true },

    { bypassEligibility: true },
  ])(
    "rejects unauthorized properties %j",

    (extra) => {
      expect(
        bulkIdCardPrintRequestSchema.safeParse({
          cardIds: [CARD_ID],

          format: "A4",

          ...extra,
        }).success
      ).toBe(false);
    }
  );
});

describe("Candidate filters", () => {
  it("applies default pagination", () => {
    const result =
      bulkIdCardCandidateFiltersSchema.parse(
        {}
      );

    expect(result.page).toBe(1);

    expect(result.pageSize).toBe(20);
  });

  it("rejects excessive page sizes", () => {
    expect(
      bulkIdCardCandidateFiltersSchema.safeParse({
        pageSize: 1000,
      }).success
    ).toBe(false);
  });

  it("rejects filter syntax injection", () => {
    expect(
      bulkIdCardCandidateFiltersSchema.safeParse({
        search:
          "test),state_id.eq.fake",
      }).success
    ).toBe(false);
  });

  it("accepts registration ID searches", () => {
    expect(
      bulkIdCardCandidateFiltersSchema.safeParse({
        search:
          "NPCMS-2027-00001",
      }).success
    ).toBe(true);
  });
});

describe("Bulk participant selection", () => {
  it("rejects duplicate participants", () => {
    expect(
      bulkIdCardSelectionSchema.safeParse([
        CARD_ID,
        CARD_ID,
      ]).success
    ).toBe(false);
  });

  it("accepts unique participants", () => {
    expect(
      bulkIdCardSelectionSchema.safeParse([
        CARD_ID,
        SECOND_CARD_ID,
      ]).success
    ).toBe(true);
  });
});

describe("Batch processing", () => {
  it("splits 100 participants into 13 PDF batches", () => {
    const items =
      Array.from(
        { length: 100 },

        (_, index) => index
      );

    const batches =
      chunkItems(items, 8);

    expect(
      batches.length
    ).toBe(13);

    expect(
      batches[0].length
    ).toBe(8);

    expect(
      batches[12].length
    ).toBe(4);
  });

  it("preserves participant order", () => {
    const items = [
      1, 2, 3, 4, 5,
    ];

    expect(
      chunkItems(
        items,
        2
      ).flat()
    ).toEqual(items);
  });

  it("handles empty input", () => {
    expect(
      chunkItems([], 8)
    ).toEqual([]);
  });

  it("rejects invalid batch sizes", () => {
    expect(() =>
      chunkItems(
        [1, 2],
        0
      )
    ).toThrow();
  });
});

describe("A4 bulk print layout", () => {
  it("preserves CR80 card dimensions", () => {
    for (
      let index = 0;
      index < 8;
      index++
    ) {
      const position =
        getBulkA4CardPosition(
          index,
          "FRONT"
        );

      expect(
        position.width
      ).toBe(CARD_WIDTH);

      expect(
        position.height
      ).toBe(CARD_HEIGHT);
    }
  });

  it("keeps all eight cards within A4 boundaries", () => {
    for (
      const side
      of [
        "FRONT",
        "BACK",
      ] as const
    ) {
      for (
        let index = 0;
        index < 8;
        index++
      ) {
        const position =
          getBulkA4CardPosition(
            index,
            side
          );

        expect(
          position.x
        ).toBeGreaterThan(0);

        expect(
          position.y
        ).toBeGreaterThan(0);

        expect(
          position.x +
            position.width
        ).toBeLessThan(
          A4_WIDTH
        );

        expect(
          position.y +
            position.height
        ).toBeLessThan(
          A4_HEIGHT
        );
      }
    }
  });

  it("mirrors the back-side columns", () => {
    const frontLeft =
      getBulkA4CardPosition(
        0,
        "FRONT"
      );

    const frontRight =
      getBulkA4CardPosition(
        1,
        "FRONT"
      );

    const back =
      getBulkA4CardPosition(
        0,
        "BACK"
      );

    expect(back.x).toBe(
      frontRight.x
    );

    expect(back.y).toBe(
      frontLeft.y
    );
  });

  it("prevents horizontal card overlap", () => {
    const left =
      getBulkA4CardPosition(
        0,
        "FRONT"
      );

    const right =
      getBulkA4CardPosition(
        1,
        "FRONT"
      );

    expect(
      left.x + left.width
    ).toBeLessThan(
      right.x
    );
  });

  it("prevents vertical card overlap", () => {
    const top =
      getBulkA4CardPosition(
        0,
        "FRONT"
      );

    const bottom =
      getBulkA4CardPosition(
        2,
        "FRONT"
      );

    expect(
      bottom.y + bottom.height
    ).toBeLessThan(
      top.y
    );
  });

  it("rejects invalid positions", () => {
    expect(() =>
      getBulkA4CardPosition(
        8,
        "FRONT"
      )
    ).toThrow();
  });
});

describe("Bulk page counts", () => {
  it("uses two pages for eight A4 cards", () => {
    expect(
      getBulkPrintPageCount(
        8,
        "A4"
      )
    ).toBe(2);
  });

  it("uses 26 pages for 100 A4 cards", () => {
    expect(
      getBulkPrintPageCount(
        100,
        "A4"
      )
    ).toBe(26);
  });

  it("uses two pages per CR80 card", () => {
    expect(
      getBulkPrintPageCount(
        100,
        "CR80"
      )
    ).toBe(200);
  });

  it("returns zero pages for no cards", () => {
    expect(
      getBulkPrintPageCount(
        0,
        "A4"
      )
    ).toBe(0);
  });
});

describe("Bulk PDF filenames", () => {
  it("includes format and batch number", () => {
    expect(
      createBulkIdCardFileName(
        "A4",
        2
      )
    ).toMatch(
      /^NPCMS-ID-CARDS-A4-batch-02-.*\.pdf$/
    );
  });
});