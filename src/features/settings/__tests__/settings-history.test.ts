import {
  describe,
  expect,
  it,
} from "vitest";

import {
  settingsHistoryFiltersSchema,
  settingsHistoryRecordSchema,
  settingsHistoryResponseSchema,
} from "../schemas/settings-history.schema";

import {
  formatHistoryValue,
  formatHistoryTimestamp,
  getHistoryActionLabel,
  getSettingsHistoryDifferences,
  getHistoryTotalPages,
  humanizeHistoryField,
} from "../utils/settings-history.utils";

import type {
  SettingsHistoryRecord,
} from "../types/settings-history.types";

const ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const record: SettingsHistoryRecord = {
  id: ID,

  category: "BRANDING",

  action: "PLATFORM_SETTINGS_UPDATED",

  actorId: ID,

  editionId: null,

  previousVersion: 1,

  newVersion: 2,

  previousValue: {
    primaryColor: "#14532D",

    cardHeading: "NATIONAL PRINCIPAL CUP",
  },

  newValue: {
    primaryColor: "#123F2A",

    cardHeading: "NATIONAL PRINCIPAL CUP",
  },

  changedFields: [
    "primary_color",
  ],

  changedAt:
    "2026-12-30T12:00:00Z",

  source: "FULL_HISTORY",
};

describe("Settings history filters", () => {
  it.each([
    "ALL",
    "GENERAL",
    "BRANDING",
    "BRANDING_ASSETS",
    "ELIGIBILITY",
    "CHAMPIONSHIP",
    "PREFERENCES",
  ])("accepts category %s", (category) => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category,

        page: 1,

        pageSize: 20,
      }).success
    ).toBe(true);
  });

  it.each([
    10,
    20,
    50,
    100,
  ])("accepts page size %s", (pageSize) => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "ALL",

        page: 1,

        pageSize,
      }).success
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    10001,
  ])("rejects page %s", (page) => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "ALL",

        page,

        pageSize: 20,
      }).success
    ).toBe(false);
  });

  it("rejects unsupported categories", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "PASSWORDS",

        page: 1,

        pageSize: 20,
      }).success
    ).toBe(false);
  });

  it("rejects unsupported page sizes", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "ALL",

        page: 1,

        pageSize: 500,
      }).success
    ).toBe(false);
  });

  it("rejects target administrator identifiers", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "PREFERENCES",

        page: 1,

        pageSize: 20,

        userId: ID,
      }).success
    ).toBe(false);
  });
});

describe("Settings history records", () => {
  it("accepts a complete history record", () => {
    expect(
      settingsHistoryRecordSchema.safeParse(
        record
      ).success
    ).toBe(true);
  });

  it("accepts an audit-only record", () => {
    expect(
      settingsHistoryRecordSchema.safeParse({
        ...record,

        category: "CHAMPIONSHIP",

        source: "AUDIT_EVENT",

        previousValue: null,

        previousVersion: null,

        newValue: {
          newVersion: 1,
        },
      }).success
    ).toBe(true);
  });

  it("rejects invalid identifiers", () => {
    expect(
      settingsHistoryRecordSchema.safeParse({
        ...record,

        id: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects invalid timestamps", () => {
    expect(
      settingsHistoryRecordSchema.safeParse({
        ...record,

        changedAt: "invalid",
      }).success
    ).toBe(false);
  });

  it("accepts an empty history response", () => {
    expect(
      settingsHistoryResponseSchema.safeParse({
        canViewGlobalHistory: false,

        page: 1,

        pageSize: 20,

        total: 0,

        records: [],
      }).success
    ).toBe(true);
  });

  it("accepts a populated history response", () => {
    expect(
      settingsHistoryResponseSchema.safeParse({
        canViewGlobalHistory: true,

        page: 1,

        pageSize: 20,

        total: 1,

        records: [record],
      }).success
    ).toBe(true);
  });
});

describe("Settings history comparison", () => {
  it("returns only changed fields", () => {
    expect(
      getSettingsHistoryDifferences(
        record
      )
    ).toEqual([
      {
        field: "primaryColor",

        label: "Primary colour",

        previousValue: "#14532D",

        newValue: "#123F2A",
      },
    ]);
  });

  it("detects newly configured values", () => {
    const differences =
      getSettingsHistoryDifferences({
        ...record,

        previousValue: {
          logoPath: null,
        },

        newValue: {
          logoPath: "logos/example.png",
        },
      });

    expect(differences).toHaveLength(1);

    expect(
      differences[0].previousValue
    ).toBeNull();
  });

  it("detects removed fields", () => {
    const differences =
      getSettingsHistoryDifferences({
        ...record,

        previousValue: {
          supportEmail:
            "support@example.com",
        },

        newValue: {},
      });

    expect(differences).toHaveLength(1);

    expect(
      differences[0].newValue
    ).toBeUndefined();
  });

  it("ignores object key ordering", () => {
    expect(
      getSettingsHistoryDifferences({
        ...record,

        previousValue: {
          nested: {
            a: 1,
            b: 2,
          },
        },

        newValue: {
          nested: {
            b: 2,
            a: 1,
          },
        },
      })
    ).toEqual([]);
  });

  it("does not fabricate audit-only differences", () => {
    expect(
      getSettingsHistoryDifferences({
        ...record,

        source: "AUDIT_EVENT",

        previousValue: null,
      })
    ).toEqual([]);
  });

  it("returns no differences for identical values", () => {
    expect(
      getSettingsHistoryDifferences({
        ...record,

        newValue:
          record.previousValue,
      })
    ).toEqual([]);
  });
});

describe("Settings history formatting", () => {
  it("formats null values", () => {
    expect(
      formatHistoryValue(null)
    ).toBe("Not configured");
  });

  it("formats undefined values", () => {
    expect(
      formatHistoryValue(undefined)
    ).toBe("Not configured");
  });

  it("formats boolean values", () => {
    expect(
      formatHistoryValue(true)
    ).toBe("Yes");

    expect(
      formatHistoryValue(false)
    ).toBe("No");
  });

  it("formats numeric values", () => {
    expect(
      formatHistoryValue(20)
    ).toBe("20");
  });

  it("formats arrays", () => {
    expect(
      formatHistoryValue([
        "Football",
        "Basketball",
      ])
    ).toBe(
      "Football, Basketball"
    );
  });

  it("humanizes snake case fields", () => {
    expect(
      humanizeHistoryField(
        "sidebar_collapsed"
      )
    ).toBe(
      "Sidebar collapsed"
    );
  });

  it("uses predefined field labels", () => {
    expect(
      humanizeHistoryField(
        "primaryColor"
      )
    ).toBe("Primary colour");
  });

  it("uses predefined action labels", () => {
    expect(
      getHistoryActionLabel(
        "PLATFORM_SETTINGS_UPDATED"
      )
    ).toBe(
      "Platform settings updated"
    );
  });

  it("formats history timestamps", () => {
    expect(
      formatHistoryTimestamp(
        record.changedAt
      )
    ).toContain("2026");
  });
});

describe("Settings history pagination", () => {
  it("returns one page for empty results", () => {
    expect(
      getHistoryTotalPages(0, 20)
    ).toBe(1);
  });

  it("calculates complete pages", () => {
    expect(
      getHistoryTotalPages(100, 20)
    ).toBe(5);
  });

  it("rounds up incomplete pages", () => {
    expect(
      getHistoryTotalPages(101, 20)
    ).toBe(6);
  });

  it("handles invalid page size defensively", () => {
    expect(
      getHistoryTotalPages(100, 0)
    ).toBe(1);
  });
});