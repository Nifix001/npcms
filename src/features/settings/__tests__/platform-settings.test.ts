import {

  describe,

  expect,

  it,

} from "vitest";

import {

  PLATFORM_SETTINGS_DEFAULTS,

} from "../constants/platform-settings.constants";

import {

  generalPlatformSettingsSchema,

  generalPlatformSettingsRecordSchema,

  updateGeneralPlatformSettingsSchema,

  updateGeneralPlatformSettingsResultSchema,

} from "../schemas/platform-settings.schema";

import {

  getChangedPlatformSettingsFields,

  hasPlatformSettingsChanged,

  normalizeOptionalSetting,

  normalizeGeneralPlatformSettings,

} from "../utils/platform-settings.utils";


const requestId =
  "550e8400-e29b-41d4-a716-446655440000";


const defaultSettings = {

  ...PLATFORM_SETTINGS_DEFAULTS,

};


const sampleRecord = {

  key: "general",

  settings: defaultSettings,

  version: 1,

  updatedAt: "2026-12-29T10:00:00Z",

  canManage: true,

};


describe("General platform settings validation", () => {

  it("accepts the default platform settings", () => {

    expect(

      generalPlatformSettingsSchema.safeParse(

        defaultSettings

      ).success

    ).toBe(true);

  });


  it("rejects a short platform name", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        platformName: "A",

      }).success

    ).toBe(false);

  });


  it("normalizes platform abbreviations", () => {

    const result =
      generalPlatformSettingsSchema.parse({

        ...defaultSettings,

        platformShortName: "npcms",

      });

    expect(
      result.platformShortName
    ).toBe("NPCMS");

  });


  it("rejects invalid abbreviations", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        platformShortName: "NPCMS!",

      }).success

    ).toBe(false);

  });


  it("accepts a valid support email", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        supportEmail: "support@example.org",

      }).success

    ).toBe(true);

  });


  it("rejects an invalid support email", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        supportEmail: "invalid-email",

      }).success

    ).toBe(false);

  });


  it("accepts an international phone number", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        supportPhone: "+2348012345678",

      }).success

    ).toBe(true);

  });


  it("rejects a phone number without country code", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        supportPhone: "08012345678",

      }).success

    ).toBe(false);

  });


  it("rejects unsupported timezones", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        timezone: "America/New_York",

      }).success

    ).toBe(false);

  });


  it("rejects unsupported locales", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        locale: "fr-FR",

      }).success

    ).toBe(false);

  });


  it("rejects control characters", () => {

    expect(

      generalPlatformSettingsSchema.safeParse({

        ...defaultSettings,

        platformName: "NPCMS\nPlatform",

      }).success

    ).toBe(false);

  });


  it.each([

    { allowNationalVerification: true },

    { disableBiometrics: true },

    { serviceRoleKey: "secret" },

    { bypassAuthorization: true },

    { allowUnverifiedIdCards: true },

  ])(

    "rejects unrecognized settings",

    (extraSettings) => {

      expect(

        generalPlatformSettingsSchema.safeParse({

          ...defaultSettings,

          ...extraSettings,

        }).success

      ).toBe(false);

    }

  );

});


describe("Platform settings update requests", () => {

  it("accepts a valid update request", () => {

    expect(

      updateGeneralPlatformSettingsSchema.safeParse({

        requestId,

        expectedVersion: 1,

        settings: defaultSettings,

      }).success

    ).toBe(true);

  });


  it("rejects an invalid request identifier", () => {

    expect(

      updateGeneralPlatformSettingsSchema.safeParse({

        requestId: "invalid",

        expectedVersion: 1,

        settings: defaultSettings,

      }).success

    ).toBe(false);

  });


  it.each([0, -1, 1.5, 2147483648])(

    "rejects invalid version %s",

    (version) => {

      expect(

        updateGeneralPlatformSettingsSchema.safeParse({

          requestId,

          expectedVersion: version,

          settings: defaultSettings,

        }).success

      ).toBe(false);

    }

  );


  it("rejects administrator impersonation fields", () => {

    expect(

      updateGeneralPlatformSettingsSchema.safeParse({

        requestId,

        expectedVersion: 1,

        settings: defaultSettings,

        actorId: requestId,

      }).success

    ).toBe(false);

  });

});


describe("Platform settings responses", () => {

  it("accepts a valid settings record", () => {

    expect(

      generalPlatformSettingsRecordSchema.safeParse(

        sampleRecord

      ).success

    ).toBe(true);

  });


  it("accepts a read-only settings record", () => {

    expect(

      generalPlatformSettingsRecordSchema.safeParse({

        ...sampleRecord,

        canManage: false,

      }).success

    ).toBe(true);

  });


  it("accepts a successful update response", () => {

    expect(

      updateGeneralPlatformSettingsResultSchema.safeParse({

        ...sampleRecord,

        version: 2,

        changed: true,

        reused: false,

        appliedVersion: 2,

        historyId: requestId,

      }).success

    ).toBe(true);

  });


  it("accepts a no-op update response", () => {

    expect(

      updateGeneralPlatformSettingsResultSchema.safeParse({

        ...sampleRecord,

        changed: false,

        reused: false,

        appliedVersion: 1,

        historyId: null,

      }).success

    ).toBe(true);

  });


  it("rejects changed records without history", () => {

    expect(

      updateGeneralPlatformSettingsResultSchema.safeParse({

        ...sampleRecord,

        changed: true,

        reused: false,

        appliedVersion: 1,

        historyId: null,

      }).success

    ).toBe(false);

  });


  it("accepts a retried request with a newer current version", () => {

    expect(

      updateGeneralPlatformSettingsResultSchema.safeParse({

        ...sampleRecord,

        version: 3,

        changed: true,

        reused: true,

        appliedVersion: 2,

        historyId: requestId,

      }).success

    ).toBe(true);

  });

});


describe("Platform settings utilities", () => {

  it("detects unchanged settings", () => {

    expect(

      hasPlatformSettingsChanged(

        defaultSettings,

        { ...defaultSettings }

      )

    ).toBe(false);

  });


  it("identifies changed settings fields", () => {

    expect(

      getChangedPlatformSettingsFields(

        defaultSettings,

        {

          ...defaultSettings,

          supportEmail: "support@example.org",

        }

      )

    ).toEqual(["supportEmail"]);

  });


  it("detects multiple changed fields", () => {

    expect(

      getChangedPlatformSettingsFields(

        defaultSettings,

        {

          ...defaultSettings,

          platformName: "NPCMS Platform",

          supportEmail: "support@example.org",

        }

      )

    ).toEqual([

      "platformName",

      "supportEmail",

    ]);

  });


  it.each(["", " ", null, undefined])(

    "normalizes empty optional settings",

    (value) => {

      expect(

        normalizeOptionalSetting(value)

      ).toBeNull();

    }

  );


  it("normalizes general settings", () => {

    const result = normalizeGeneralPlatformSettings({

      ...defaultSettings,

      platformName: " NPCMS Platform ",

      platformShortName: "npcms",

      supportEmail: " ",

    });

    expect(
      result.platformName
    ).toBe("NPCMS Platform");

    expect(
      result.platformShortName
    ).toBe("NPCMS");

    expect(
      result.supportEmail
    ).toBeNull();

  });

});