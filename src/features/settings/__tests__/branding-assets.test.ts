import {
  describe,
  expect,
  it,
} from "vitest";

import {
  brandingAssetsSchema,
  brandingAssetsRecordSchema,
  brandingAssetUploadSchema,
  logoPathSchema,
  registrationFormPathSchema,
} from "../schemas/branding-assets.schema";

const id =
  "bd976438-b326-470a-a312-5a93d5a0d889";

describe("Branding assets", () => {
  it("accepts empty asset configuration", () => {
    expect(
      brandingAssetsSchema.safeParse({
        logoPath: null,
        registrationFormPath: null,
      }).success
    ).toBe(true);
  });

  it("accepts a valid logo path", () => {
    expect(
      logoPathSchema.safeParse(
        `logos/${id}.png`
      ).success
    ).toBe(true);
  });

  it("accepts a valid registration form path", () => {
    expect(
      registrationFormPathSchema.safeParse(
        `registration-forms/${id}.pdf`
      ).success
    ).toBe(true);
  });

  it.each([
    "../logo.png",
    "logos/logo.png",
    "https://example.com/logo.png",
    `logos/${id}.svg`,
    `logos/${id}.jpg`,
    `registration-forms/${id}.png`,
  ])("rejects unsafe logo path %s", (path) => {
    expect(
      logoPathSchema.safeParse(path).success
    ).toBe(false);
  });

  it("rejects additional settings properties", () => {
    expect(
      brandingAssetsSchema.safeParse({
        logoPath: null,
        registrationFormPath: null,
        publicAccess: true,
      }).success
    ).toBe(false);
  });

  it("accepts a valid settings record", () => {
    expect(
      brandingAssetsRecordSchema.safeParse({
        key: "branding_assets",
        settings: {
          logoPath: null,
          registrationFormPath: null,
        },
        version: 1,
        updatedAt: "2026-12-30T12:00:00Z",
        canManage: true,
      }).success
    ).toBe(true);
  });

  it("rejects an empty logo file", () => {
    expect(
      brandingAssetUploadSchema.safeParse({
        requestId: id,
        expectedVersion: 1,
        assetType: "LOGO",
        file: new File([], "logo.png", {
          type: "image/png",
        }),
      }).success
    ).toBe(false);
  });

  it("rejects unsupported logo MIME types", () => {
    expect(
      brandingAssetUploadSchema.safeParse({
        requestId: id,
        expectedVersion: 1,
        assetType: "LOGO",
        file: new File(
          ["test"],
          "logo.svg",
          {
            type: "image/svg+xml",
          }
        ),
      }).success
    ).toBe(false);
  });

  it("rejects oversized logos", () => {
    expect(
      brandingAssetUploadSchema.safeParse({
        requestId: id,
        expectedVersion: 1,
        assetType: "LOGO",
        file: new File(
          [new Uint8Array(1024 * 1024 + 1)],
          "logo.png",
          {
            type: "image/png",
          }
        ),
      }).success
    ).toBe(false);
  });

  it("rejects oversized registration forms", () => {
    expect(
      brandingAssetUploadSchema.safeParse({
        requestId: id,
        expectedVersion: 1,
        assetType: "REGISTRATION_FORM",
        file: new File(
          [new Uint8Array(5 * 1024 * 1024 + 1)],
          "registration.pdf",
          {
            type: "application/pdf",
          }
        ),
      }).success
    ).toBe(false);
  });
});