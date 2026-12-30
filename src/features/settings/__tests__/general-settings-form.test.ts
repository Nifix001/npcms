import {
  describe,
  expect,
  it,
} from "vitest";

import {
  PLATFORM_SETTINGS_DEFAULTS,
} from "../constants/platform-settings.constants";

import {
  generalSettingsFormSchema,
} from "../schemas/general-settings-form.schema";

import {
  toGeneralSettingsFormValues,
  toGeneralPlatformSettings,
  getGeneralSettingsChanges,
  prepareGeneralSettingsUpdate,
  formatGeneralSettingValue,
  toPlatformIdentity,
} from "../utils/general-settings-form.utils";

import type {
  GeneralPlatformSettingsRecord,
} from "../types/platform-settings.types";

const defaultSettings = {
  ...PLATFORM_SETTINGS_DEFAULTS,
};

const record: GeneralPlatformSettingsRecord = {
  key: "general",
  settings: defaultSettings,
  version: 3,
  updatedAt: "2026-12-30T09:00:00Z",
  canManage: true,
};

const requestId =
  "550e8400-e29b-41d4-a716-446655440000";

describe("General settings form conversion", () => {
  it("converts null contact fields to empty strings", () => {
    const result =
      toGeneralSettingsFormValues(defaultSettings);

    expect(result.supportEmail).toBe("");
    expect(result.supportPhone).toBe("");
  });

  it("converts empty contact fields back to null", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      toGeneralPlatformSettings(values);

    expect(result.supportEmail).toBeNull();
    expect(result.supportPhone).toBeNull();
  });

  it("normalizes platform abbreviations", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      toGeneralPlatformSettings({
        ...values,
        platformShortName: "npcms",
      });

    expect(result.platformShortName).toBe("NPCMS");
  });

  it("normalizes whitespace in optional fields", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      toGeneralPlatformSettings({
        ...values,
        supportEmail: "   ",
        supportPhone: "   ",
      });

    expect(result.supportEmail).toBeNull();
    expect(result.supportPhone).toBeNull();
  });

  it("preserves valid contact information", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      toGeneralPlatformSettings({
        ...values,
        supportEmail: "support@example.org",
        supportPhone: "+2348012345678",
      });

    expect(result.supportEmail).toBe(
      "support@example.org"
    );

    expect(result.supportPhone).toBe(
      "+2348012345678"
    );
  });
});

describe("General settings form validation", () => {
  const values =
    toGeneralSettingsFormValues(defaultSettings);

  it("accepts valid form defaults", () => {
    expect(
      generalSettingsFormSchema.safeParse(values)
        .success
    ).toBe(true);
  });

  it("rejects invalid email addresses", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        supportEmail: "invalid-email",
      }).success
    ).toBe(false);
  });

  it("rejects local phone numbers", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        supportPhone: "08012345678",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported timezones", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        timezone: "Europe/London",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported locales", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        locale: "en-US",
      }).success
    ).toBe(false);
  });

  it("rejects unexpected authorization fields", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        canManage: true,
      }).success
    ).toBe(false);
  });

  it("rejects biometric policy injection", () => {
    expect(
      generalSettingsFormSchema.safeParse({
        ...values,
        disableBiometrics: true,
      }).success
    ).toBe(false);
  });
});

describe("General settings change detection", () => {
  it("returns no changes for identical settings", () => {
    expect(
      getGeneralSettingsChanges(
        defaultSettings,
        { ...defaultSettings }
      )
    ).toEqual([]);
  });

  it("returns previous and updated values", () => {
    const result =
      getGeneralSettingsChanges(
        defaultSettings,
        {
          ...defaultSettings,
          supportEmail: "support@example.org",
        }
      );

    expect(result).toEqual([
      {
        field: "supportEmail",
        label: "Support email",
        previousValue: null,
        newValue: "support@example.org",
      },
    ]);
  });

  it("detects multiple configuration changes", () => {
    const result =
      getGeneralSettingsChanges(
        defaultSettings,
        {
          ...defaultSettings,
          platformName: "NPCMS Platform",
          supportPhone: "+2348012345678",
        }
      );

    expect(result).toHaveLength(2);
  });

  it("detects removal of optional contact information", () => {
    const result =
      getGeneralSettingsChanges(
        {
          ...defaultSettings,
          supportEmail: "support@example.org",
        },
        defaultSettings
      );

    expect(result[0]?.newValue).toBeNull();
  });
});

describe("General settings update preparation", () => {
  it("returns null when no settings changed", () => {
    const result =
      prepareGeneralSettingsUpdate(
        record,
        toGeneralSettingsFormValues(defaultSettings),
        requestId
      );

    expect(result).toBeNull();
  });

  it("ignores normalization-only changes", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      prepareGeneralSettingsUpdate(
        record,
        {
          ...values,
          platformShortName: "npcms",
        },
        requestId
      );

    expect(result).toBeNull();
  });

  it("preserves the request identifier", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      prepareGeneralSettingsUpdate(
        record,
        {
          ...values,
          platformName: "NPCMS Platform",
        },
        requestId
      );

    expect(result?.requestId).toBe(requestId);
  });

  it("uses the currently loaded settings version", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      prepareGeneralSettingsUpdate(
        record,
        {
          ...values,
          platformName: "NPCMS Platform",
        },
        requestId
      );

    expect(result?.expectedVersion).toBe(3);
  });

  it("prepares normalized database values", () => {
    const values =
      toGeneralSettingsFormValues(defaultSettings);

    const result =
      prepareGeneralSettingsUpdate(
        record,
        {
          ...values,
          platformName: " NPCMS Platform ",
          supportEmail: "",
        },
        requestId
      );

    expect(result?.settings.platformName).toBe(
      "NPCMS Platform"
    );

    expect(result?.settings.supportEmail).toBeNull();
  });
});

describe("Platform identity utilities", () => {
  it("extracts the approved platform identity", () => {
    expect(
      toPlatformIdentity(defaultSettings)
    ).toEqual({
      name: defaultSettings.platformName,
      shortName: defaultSettings.platformShortName,
      organizationName: defaultSettings.organizationName,
      supportEmail: null,
      supportPhone: null,
    });
  });

  it("formats unconfigured optional values", () => {
    expect(
      formatGeneralSettingValue(null)
    ).toBe("Not configured");
  });

  it("preserves configured values", () => {
    expect(
      formatGeneralSettingValue("NPCMS")
    ).toBe("NPCMS");
  });
});