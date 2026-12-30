import {
  describe,
  expect,
  it,
} from "vitest";

import {
  brandingSettingsSchema,
  brandingSettingsRecordSchema,
  updateBrandingSettingsSchema,
} from "../schemas/branding-settings.schema";

import {
  DEFAULT_BRANDING_SETTINGS,
} from "../types/branding-settings.types";

import {
  settingsHistoryFiltersSchema,
  settingsHistoryRecordSchema,
  settingsHistoryResponseSchema,
} from "../schemas/settings-history.schema";

import {
  getSettingsHistoryDifferences,
  getHistoryTotalPages,
} from "../utils/settings-history.utils";

import type {
  SettingsHistoryRecord,
} from "../types/settings-history.types";

const REQUEST_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const ADMIN_ID =
  "ef976438-b326-470a-a312-5a93d5a0d889";

const UPDATED_AT =
  "2026-12-30T12:00:00Z";

const UPDATED_BRANDING = {
  ...DEFAULT_BRANDING_SETTINGS,

  primaryColor: "#123F2A",
};

function createHistoryRecord(
  overrides: Partial<SettingsHistoryRecord> = {}
): SettingsHistoryRecord {
  return {
    id: REQUEST_ID,

    category: "BRANDING",

    action: "PLATFORM_SETTINGS_UPDATED",

    actorId: ADMIN_ID,

    editionId: null,

    previousVersion: 1,

    newVersion: 2,

    previousValue: {
      ...DEFAULT_BRANDING_SETTINGS,
    },

    newValue: {
      ...UPDATED_BRANDING,
    },

    changedFields: [
      "primary_color",
    ],

    changedAt: UPDATED_AT,

    source: "FULL_HISTORY",

    ...overrides,
  };
}

describe("Settings integration: branding contract", () => {
  it("accepts the default platform branding", () => {
    expect(
      brandingSettingsSchema.safeParse(
        DEFAULT_BRANDING_SETTINGS
      ).success
    ).toBe(true);
  });

  it("accepts an updated branding configuration", () => {
    expect(
      brandingSettingsSchema.safeParse(
        UPDATED_BRANDING
      ).success
    ).toBe(true);
  });

  it("rejects unsupported branding properties", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...UPDATED_BRANDING,

        arbitraryProperty: true,
      }).success
    ).toBe(false);
  });

  it("rejects CSS injection through colour fields", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...UPDATED_BRANDING,

        primaryColor:
          "red; background: url(example.com)",
      }).success
    ).toBe(false);
  });

  it("rejects HTML markup in card headings", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...UPDATED_BRANDING,

        cardHeading:
          "<script>alert(1)</script>",
      }).success
    ).toBe(false);
  });

  it("rejects excessively long card headings", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...UPDATED_BRANDING,

        cardHeading:
          "A".repeat(100),
      }).success
    ).toBe(false);
  });

  it("rejects colours outside the approved range", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...UPDATED_BRANDING,

        primaryColor: "#FFFFFF",
      }).success
    ).toBe(false);
  });

  it("accepts a versioned branding response", () => {
    expect(
      brandingSettingsRecordSchema.safeParse({
        key: "branding",

        settings: UPDATED_BRANDING,

        version: 2,

        updatedAt: UPDATED_AT,

        canManage: true,
      }).success
    ).toBe(true);
  });

  it("accepts a read-only branding response", () => {
    expect(
      brandingSettingsRecordSchema.safeParse({
        key: "branding",

        settings: UPDATED_BRANDING,

        version: 2,

        updatedAt: UPDATED_AT,

        canManage: false,
      }).success
    ).toBe(true);
  });
});

describe("Settings integration: update contracts", () => {
  it("requires a valid request identifier", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId: "invalid",

        expectedVersion: 1,

        settings: UPDATED_BRANDING,
      }).success
    ).toBe(false);
  });

  it("rejects a zero expected version", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId: REQUEST_ID,

        expectedVersion: 0,

        settings: UPDATED_BRANDING,
      }).success
    ).toBe(false);
  });

  it("rejects a client-supplied administrator identity", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId: REQUEST_ID,

        expectedVersion: 1,

        settings: UPDATED_BRANDING,

        administratorId: ADMIN_ID,
      }).success
    ).toBe(false);
  });

  it("accepts a valid versioned update request", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId: REQUEST_ID,

        expectedVersion: 1,

        settings: UPDATED_BRANDING,
      }).success
    ).toBe(true);
  });
});

describe("Settings integration: branding history", () => {
  it("accepts a branding change history record", () => {
    const record = createHistoryRecord();

    expect(
      settingsHistoryRecordSchema.safeParse(
        record
      ).success
    ).toBe(true);
  });

  it("validates both branding history snapshots", () => {
    const record = createHistoryRecord();

    expect(
      brandingSettingsSchema.safeParse(
        record.previousValue
      ).success
    ).toBe(true);

    expect(
      brandingSettingsSchema.safeParse(
        record.newValue
      ).success
    ).toBe(true);
  });

  it("displays only the modified branding field", () => {
    const differences =
      getSettingsHistoryDifferences(
        createHistoryRecord()
      );

    expect(differences).toHaveLength(1);

    expect(differences[0]).toEqual({
      field: "primaryColor",

      label: "Primary colour",

      previousValue:
        DEFAULT_BRANDING_SETTINGS.primaryColor,

      newValue:
        UPDATED_BRANDING.primaryColor,
    });
  });

  it("does not invent differences for audit-only events", () => {
    const record = createHistoryRecord({
      category: "CHAMPIONSHIP",

      source: "AUDIT_EVENT",

      previousValue: null,

      newValue: {
        previousVersion: 1,

        newVersion: 2,
      },
    });

    expect(
      getSettingsHistoryDifferences(
        record
      )
    ).toEqual([]);
  });

  it("does not mutate the original history snapshots", () => {
    const record = createHistoryRecord();

    const original =
      JSON.stringify(record);

    getSettingsHistoryDifferences(
      record
    );

    expect(
      JSON.stringify(record)
    ).toBe(original);
  });
});

describe("Settings integration: history query contracts", () => {
  it("rejects unsupported history categories", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "AUTHENTICATION",

        page: 1,

        pageSize: 20,
      }).success
    ).toBe(false);
  });

  it("rejects excessive pagination sizes", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "ALL",

        page: 1,

        pageSize: 1000,
      }).success
    ).toBe(false);
  });

  it("rejects a supplied target user identifier", () => {
    expect(
      settingsHistoryFiltersSchema.safeParse({
        category: "PREFERENCES",

        page: 1,

        pageSize: 20,

        userId: ADMIN_ID,
      }).success
    ).toBe(false);
  });

  it("accepts all supported history page sizes", () => {
    for (const pageSize of [
      10,
      20,
      50,
      100,
    ]) {
      expect(
        settingsHistoryFiltersSchema.safeParse({
          category: "ALL",

          page: 1,

          pageSize,
        }).success
      ).toBe(true);
    }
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

  it("calculates history pagination correctly", () => {
    expect(
      getHistoryTotalPages(101, 20)
    ).toBe(6);

    expect(
      getHistoryTotalPages(101, 50)
    ).toBe(3);

    expect(
      getHistoryTotalPages(0, 20)
    ).toBe(1);
  });
});