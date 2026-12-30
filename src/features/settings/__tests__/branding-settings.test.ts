import {
  describe,
  expect,
  it,
} from "vitest";

import {
  brandingColorSchema,
  brandingSettingsSchema,
  brandingSettingsRecordSchema,
  updateBrandingSettingsSchema,
} from "../schemas/branding-settings.schema";

import {
  DEFAULT_BRANDING_SETTINGS,
} from "../types/branding-settings.types";

describe("Branding settings validation", () => {
  it("accepts default branding", () => {
    expect(
      brandingSettingsSchema.safeParse(
        DEFAULT_BRANDING_SETTINGS
      ).success
    ).toBe(true);
  });

  it.each([
    "#14532D",
    "#166534",
    "#000000",
    "#123456",
    "#7F7F7F",
  ])("accepts dark colour %s", (color) => {
    expect(
      brandingColorSchema.safeParse(color).success
    ).toBe(true);
  });

  it.each([
    "#FFFFFF",
    "#FF0000",
    "#008000",
    "#123",
    "#GGGGGG",
    "red",
    "transparent",
    "url(example)",
    "#14532d",
  ])("rejects invalid colour %s", (color) => {
    expect(
      brandingColorSchema.safeParse(color).success
    ).toBe(false);
  });

  it("rejects excessively long headings", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        cardHeading: "A".repeat(29),
      }).success
    ).toBe(false);
  });

  it("rejects excessively long footers", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        cardFooter: "A".repeat(51),
      }).success
    ).toBe(false);
  });

  it("rejects control characters", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        cardHeading: "NPC\nCHAMPIONSHIP",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported PDF characters", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        cardHeading: "NPC 🏆",
      }).success
    ).toBe(false);
  });

  it("rejects surrounding spaces", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        cardHeading: " NPC ",
      }).success
    ).toBe(false);
  });

  it("rejects attempts to disable QR verification", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        qrRequired: false,
      }).success
    ).toBe(false);
  });

  it("rejects attempts to disable biometrics", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        biometricRequired: false,
      }).success
    ).toBe(false);
  });

  it("rejects attempts to disable signatures", () => {
    expect(
      brandingSettingsSchema.safeParse({
        ...DEFAULT_BRANDING_SETTINGS,
        signaturesRequired: false,
      }).success
    ).toBe(false);
  });

  it("accepts a valid settings record", () => {
    expect(
      brandingSettingsRecordSchema.safeParse({
        key: "branding",
        settings: DEFAULT_BRANDING_SETTINGS,
        version: 1,
        updatedAt: "2026-12-30T12:00:00Z",
        canManage: true,
      }).success
    ).toBe(true);
  });

  it("accepts read-only settings records", () => {
    expect(
      brandingSettingsRecordSchema.safeParse({
        key: "branding",
        settings: DEFAULT_BRANDING_SETTINGS,
        version: 1,
        updatedAt: "2026-12-30T12:00:00Z",
        canManage: false,
      }).success
    ).toBe(true);
  });

  it("accepts valid update requests", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId:
          "bd976438-b326-470a-a312-5a93d5a0d889",

        expectedVersion: 1,

        settings: DEFAULT_BRANDING_SETTINGS,
      }).success
    ).toBe(true);
  });

  it("rejects invalid request identifiers", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId: "invalid",
        expectedVersion: 1,
        settings: DEFAULT_BRANDING_SETTINGS,
      }).success
    ).toBe(false);
  });

  it("rejects invalid versions", () => {
    expect(
      updateBrandingSettingsSchema.safeParse({
        requestId:
          "bd976438-b326-470a-a312-5a93d5a0d889",

        expectedVersion: 0,

        settings: DEFAULT_BRANDING_SETTINGS,
      }).success
    ).toBe(false);
  });
});