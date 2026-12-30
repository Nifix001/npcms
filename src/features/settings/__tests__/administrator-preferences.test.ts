import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorThemeSchema,
  administratorPageSizeSchema,
  administratorPreferencesSchema,
  administratorPreferencesRecordSchema,
  updateAdministratorPreferencesSchema,
} from "../schemas/administrator-preferences.schema";

import {
  getDefaultPreferences,
  hasPreferenceChanges,
  preparePreferenceUpdate,
  toAdministratorPreferences,
  formatPreferenceTimestamp,
} from "../utils/administrator-preferences.utils";

import {
  DEFAULT_ADMINISTRATOR_PREFERENCES,
  type AdministratorPreferencesRecord,
} from "../types/administrator-preferences.types";

const USER_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const REQUEST_ID =
  "bd976438-b326-470a-a312-5a93d5a0d890";

const record: AdministratorPreferencesRecord = {
  userId: USER_ID,

  ...DEFAULT_ADMINISTRATOR_PREFERENCES,

  version: 1,

  updatedAt: null,
};

describe("Administrator preference validation", () => {
  it("accepts default preferences", () => {
    expect(
      administratorPreferencesSchema.safeParse(
        DEFAULT_ADMINISTRATOR_PREFERENCES
      ).success
    ).toBe(true);
  });

  it.each([
    "light",
    "dark",
    "system",
  ])("accepts theme %s", (theme) => {
    expect(
      administratorThemeSchema.safeParse(
        theme
      ).success
    ).toBe(true);
  });

  it.each([
    "automatic",
    "LIGHT",
    "custom",
    "",
    null,
  ])("rejects invalid theme %s", (theme) => {
    expect(
      administratorThemeSchema.safeParse(
        theme
      ).success
    ).toBe(false);
  });

  it.each([
    10,
    20,
    50,
    100,
  ])("accepts page size %s", (size) => {
    expect(
      administratorPageSizeSchema.safeParse(
        size
      ).success
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    25,
    1000,
    20.5,
    "20",
  ])("rejects invalid page size %s", (size) => {
    expect(
      administratorPageSizeSchema.safeParse(
        size
      ).success
    ).toBe(false);
  });

  it("accepts collapsed sidebar", () => {
    expect(
      administratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        sidebarCollapsed: true,
      }).success
    ).toBe(true);
  });

  it("rejects non-boolean sidebar values", () => {
    expect(
      administratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        sidebarCollapsed: "true",
      }).success
    ).toBe(false);
  });

  it("rejects unauthorized preference properties", () => {
    expect(
      administratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });

  it("accepts a default preference record", () => {
    expect(
      administratorPreferencesRecordSchema.safeParse(
        record
      ).success
    ).toBe(true);
  });

  it("accepts a saved preference record", () => {
    expect(
      administratorPreferencesRecordSchema.safeParse({
        ...record,
        version: 2,
        updatedAt: "2026-12-30T12:00:00Z",
      }).success
    ).toBe(true);
  });

  it("rejects invalid record versions", () => {
    expect(
      administratorPreferencesRecordSchema.safeParse({
        ...record,
        version: 0,
      }).success
    ).toBe(false);
  });

  it("accepts valid preference updates", () => {
    expect(
      updateAdministratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        requestId: REQUEST_ID,
        expectedVersion: 1,
      }).success
    ).toBe(true);
  });

  it("rejects target administrator identifiers", () => {
    expect(
      updateAdministratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        requestId: REQUEST_ID,
        expectedVersion: 1,
        userId: USER_ID,
      }).success
    ).toBe(false);
  });

  it("rejects invalid request identifiers", () => {
    expect(
      updateAdministratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        requestId: "invalid",
        expectedVersion: 1,
      }).success
    ).toBe(false);
  });

  it("rejects invalid expected versions", () => {
    expect(
      updateAdministratorPreferencesSchema.safeParse({
        ...DEFAULT_ADMINISTRATOR_PREFERENCES,
        requestId: REQUEST_ID,
        expectedVersion: 0,
      }).success
    ).toBe(false);
  });
});

describe("Administrator preference utilities", () => {
  it("extracts editable preferences", () => {
    expect(
      toAdministratorPreferences(record)
    ).toEqual(
      DEFAULT_ADMINISTRATOR_PREFERENCES
    );
  });

  it("detects theme changes", () => {
    expect(
      hasPreferenceChanges(
        record,
        {
          ...record,
          theme: "dark",
        }
      )
    ).toBe(true);
  });

  it("detects sidebar changes", () => {
    expect(
      hasPreferenceChanges(
        record,
        {
          ...record,
          sidebarCollapsed: true,
        }
      )
    ).toBe(true);
  });

  it("detects page size changes", () => {
    expect(
      hasPreferenceChanges(
        record,
        {
          ...record,
          tablePageSize: 50,
        }
      )
    ).toBe(true);
  });

  it("detects unchanged preferences", () => {
    expect(
      hasPreferenceChanges(
        record,
        DEFAULT_ADMINISTRATOR_PREFERENCES
      )
    ).toBe(false);
  });

  it("returns a fresh default object", () => {
    const defaults =
      getDefaultPreferences();

    expect(defaults).toEqual(
      DEFAULT_ADMINISTRATOR_PREFERENCES
    );

    expect(defaults).not.toBe(
      DEFAULT_ADMINISTRATOR_PREFERENCES
    );
  });

  it("prepares a versioned update", () => {
    expect(
      preparePreferenceUpdate(
        record,
        {
          ...DEFAULT_ADMINISTRATOR_PREFERENCES,
          theme: "dark",
        },
        REQUEST_ID
      )
    ).toEqual({
      requestId: REQUEST_ID,
      expectedVersion: 1,
      theme: "dark",
      sidebarCollapsed: false,
      tablePageSize: 20,
    });
  });

  it("formats default preference timestamps", () => {
    expect(
      formatPreferenceTimestamp(null)
    ).toBe(
      "Using default preferences"
    );
  });

  it("formats saved preference timestamps", () => {
    expect(
      formatPreferenceTimestamp(
        "2026-12-30T12:00:00Z"
      )
    ).toContain("2026");
  });
});