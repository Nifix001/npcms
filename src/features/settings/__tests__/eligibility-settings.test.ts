import {
  describe,
  expect,
  it,
} from "vitest";

import {
  updateEligibilitySettingsSchema,
  participantVerificationReadinessSchema,
} from "../schemas/eligibility-settings.schema";

import {
  formatEligibilityRange,
  hasEligibilityChanges,
  isHistoricalEdition,
  prepareEligibilityUpdate,
  toEligibilityFormValues,
} from "../utils/eligibility-settings.utils";

import type {
  EditionEligibilitySettings,
} from "../types/eligibility-settings.types";

const editionId =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const requestId =
  "c765f930-82f5-4f44-8bd5-cc8bbab4ab31";

const edition: EditionEligibilitySettings = {
  editionId,

  name: "National Principal Cup 2027",

  year: 2027,

  status: "REGISTRATION_OPEN",

  isCurrent: true,

  minimumAge: null,

  maximumAge: null,

  referenceDate: null,

  version: 1,
};

const validInput = {
  requestId,
  editionId,
  expectedVersion: 1,
  minimumAge: 12,
  maximumAge: 18,
  referenceDate: "2027-01-01",
};

describe("Eligibility settings validation", () => {
  it("accepts a valid age range", () => {
    expect(
      updateEligibilitySettingsSchema.safeParse(
        validInput
      ).success
    ).toBe(true);
  });

  it("accepts disabled age restrictions", () => {
    expect(
      updateEligibilitySettingsSchema.safeParse({
        ...validInput,
        minimumAge: null,
        maximumAge: null,
        referenceDate: null,
      }).success
    ).toBe(true);
  });

  it("accepts equal minimum and maximum ages", () => {
    expect(
      updateEligibilitySettingsSchema.safeParse({
        ...validInput,
        minimumAge: 15,
        maximumAge: 15,
      }).success
    ).toBe(true);
  });

  it.each([
    { minimumAge: -1 },
    { maximumAge: 101 },
    { minimumAge: 12.5 },
    { minimumAge: 19 },
    { minimumAge: null },
    { maximumAge: null },
    { referenceDate: null },
    { referenceDate: "2027-02-30" },
    { referenceDate: "invalid" },
    { expectedVersion: 0 },
    { requestId: "invalid" },
    { editionId: "invalid" },
  ])("rejects invalid configuration %j", (override) => {
    expect(
      updateEligibilitySettingsSchema.safeParse({
        ...validInput,
        ...override,
      }).success
    ).toBe(false);
  });

  it("rejects attempts to disable mandatory biometrics", () => {
    expect(
      updateEligibilitySettingsSchema.safeParse({
        ...validInput,
        requireBiometrics: false,
      }).success
    ).toBe(false);
  });

  it("rejects national verification override fields", () => {
    expect(
      updateEligibilitySettingsSchema.safeParse({
        ...validInput,
        nationalOverride: true,
      }).success
    ).toBe(false);
  });
});

describe("Eligibility settings utilities", () => {
  it("converts unconfigured settings into disabled form values", () => {
    expect(
      toEligibilityFormValues(edition)
    ).toEqual({
      enabled: false,
      minimumAge: "",
      maximumAge: "",
      referenceDate: "",
    });
  });

  it("converts configured settings into form values", () => {
    expect(
      toEligibilityFormValues({
        ...edition,
        minimumAge: 12,
        maximumAge: 18,
        referenceDate: "2027-01-01",
      })
    ).toEqual({
      enabled: true,
      minimumAge: "12",
      maximumAge: "18",
      referenceDate: "2027-01-01",
    });
  });

  it("prepares a versioned update", () => {
    expect(
      prepareEligibilityUpdate(
        edition,
        {
          enabled: true,
          minimumAge: "12",
          maximumAge: "18",
          referenceDate: "2027-01-01",
        },
        requestId
      )
    ).toEqual(validInput);
  });

  it("clears values when restrictions are disabled", () => {
    expect(
      prepareEligibilityUpdate(
        edition,
        {
          enabled: false,
          minimumAge: "12",
          maximumAge: "18",
          referenceDate: "2027-01-01",
        },
        requestId
      )
    ).toMatchObject({
      minimumAge: null,
      maximumAge: null,
      referenceDate: null,
    });
  });

  it.each([
    "",
    " ",
    "12.5",
    "abc",
    "1e1",
    "-1",
  ])("rejects invalid age input %s", (minimumAge) => {
    expect(() =>
      prepareEligibilityUpdate(
        edition,
        {
          enabled: true,
          minimumAge,
          maximumAge: "18",
          referenceDate: "2027-01-01",
        },
        requestId
      )
    ).toThrow();
  });

  it("detects changed settings", () => {
    expect(
      hasEligibilityChanges(
        edition,
        validInput
      )
    ).toBe(true);
  });

  it("detects unchanged settings", () => {
    expect(
      hasEligibilityChanges(edition, {
        ...validInput,
        minimumAge: null,
        maximumAge: null,
        referenceDate: null,
      })
    ).toBe(false);
  });

  it("formats disabled age restrictions", () => {
    expect(
      formatEligibilityRange(edition)
    ).toBe("No age restriction configured");
  });

  it("formats configured age restrictions", () => {
    expect(
      formatEligibilityRange({
        ...edition,
        minimumAge: 12,
        maximumAge: 18,
      })
    ).toBe("12–18 years");
  });

  it.each([
    "COMPLETED",
    "ARCHIVED",
  ] as const)(
    "recognizes historical edition %s",
    (status) => {
      expect(
        isHistoricalEdition({
          ...edition,
          status,
        })
      ).toBe(true);
    }
  );

  it("recognizes an active edition", () => {
    expect(
      isHistoricalEdition(edition)
    ).toBe(false);
  });
});

describe("Verification readiness response", () => {
  const response = {
    participantId: requestId,
    editionId,
    eligibilityVersion: 1,
    ready: true,

    checks: {
      registrationActive: true,
      ageEligible: true,
      schoolEligible: true,
      passportPhoto: true,
      signedRegistrationForm: true,
      biometrics: true,
      sportsRegistration: true,
    },

    biometricBasis: "HARDWARE",
  };

  it("accepts a valid hardware readiness response", () => {
    expect(
      participantVerificationReadinessSchema
        .safeParse(response).success
    ).toBe(true);
  });

  it("accepts approved exemptions", () => {
    expect(
      participantVerificationReadinessSchema
        .safeParse({
          ...response,
          biometricBasis: "APPROVED_EXEMPTION",
        }).success
    ).toBe(true);
  });

  it("rejects simulated biometric basis", () => {
    expect(
      participantVerificationReadinessSchema
        .safeParse({
          ...response,
          biometricBasis: "SIMULATED",
        }).success
    ).toBe(false);
  });

  it("rejects missing readiness checks", () => {
    expect(
      participantVerificationReadinessSchema
        .safeParse({
          ...response,
          checks: {
            ageEligible: true,
          },
        }).success
    ).toBe(false);
  });
});