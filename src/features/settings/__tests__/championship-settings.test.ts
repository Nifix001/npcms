import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createChampionshipEditionSchema,
  updateChampionshipEditionSchema,
} from "../schemas/championship-settings.schema";

import {
  getCurrentChampionshipEdition,
  getRegistrationAvailability,
  toWatDateTimeInput,
  fromWatDateTimeInput,
  CHAMPIONSHIP_STATUS_TRANSITIONS,
} from "../utils/championship-settings.utils";

import type {
  ChampionshipEdition,
} from "../types/championship-settings.types";

const edition: ChampionshipEdition = {
  id: "bd976438-b326-470a-a312-5a93d5a0d889",
  year: 2027,
  name: "National Principal Cup 2027",
  status: "REGISTRATION_OPEN",
  isCurrent: true,
  registrationEnabled: true,
  registrationAvailable: true,
  registrationOpensAt:
    "2027-01-01T00:00:00.000Z",
  registrationClosesAt:
    "2027-02-01T00:00:00.000Z",
  version: 1,
  createdAt:
    "2026-12-01T00:00:00.000Z",
  updatedAt:
    "2026-12-01T00:00:00.000Z",
};

const validUpdate = {
  editionId: edition.id,
  expectedVersion: 1,
  name: edition.name,
  status: "REGISTRATION_OPEN",
  registrationEnabled: true,
  registrationOpensAt:
    edition.registrationOpensAt,
  registrationClosesAt:
    edition.registrationClosesAt,
  makeCurrent: false,
};

const withinWindow = Date.parse(
  "2027-01-15T00:00:00.000Z"
);

describe("Championship creation", () => {
  it("accepts a valid championship edition", () => {
    expect(
      createChampionshipEditionSchema.safeParse({
        year: 2028,
        name: "National Principal Cup 2028",
      }).success
    ).toBe(true);
  });

  it("rejects an invalid year", () => {
    expect(
      createChampionshipEditionSchema.safeParse({
        year: 2200,
        name: "Invalid championship",
      }).success
    ).toBe(false);
  });

  it("rejects a short name", () => {
    expect(
      createChampionshipEditionSchema.safeParse({
        year: 2028,
        name: "A",
      }).success
    ).toBe(false);
  });
});

describe("Championship configuration", () => {
  it("accepts valid registration settings", () => {
    expect(
      updateChampionshipEditionSchema.safeParse(
        validUpdate
      ).success
    ).toBe(true);
  });

  it("rejects reversed registration dates", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        registrationClosesAt:
          "2026-12-01T00:00:00.000Z",
      }).success
    ).toBe(false);
  });

  it("rejects missing closing date", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        registrationClosesAt: null,
      }).success
    ).toBe(false);
  });

  it("rejects an open edition without dates", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        registrationOpensAt: null,
        registrationClosesAt: null,
      }).success
    ).toBe(false);
  });

  it("accepts a draft without dates", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        status: "DRAFT",
        registrationEnabled: false,
        registrationOpensAt: null,
        registrationClosesAt: null,
      }).success
    ).toBe(true);
  });

  it("rejects enabled registration on a completed edition", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        status: "COMPLETED",
      }).success
    ).toBe(false);
  });

  it("rejects an archived current edition", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        status: "ARCHIVED",
        registrationEnabled: false,
        makeCurrent: true,
      }).success
    ).toBe(false);
  });

  it("rejects an invalid version", () => {
    expect(
      updateChampionshipEditionSchema.safeParse({
        ...validUpdate,
        expectedVersion: 0,
      }).success
    ).toBe(false);
  });
});

describe("Registration availability", () => {
  it("permits registration within the window", () => {
    expect(
      getRegistrationAvailability(
        edition,
        withinWindow
      )
    ).toBe("AVAILABLE");
  });

  it("rejects an inactive edition", () => {
    expect(
      getRegistrationAvailability(
        {
          ...edition,
          isCurrent: false,
        },
        withinWindow
      )
    ).toBe("INACTIVE_EDITION");
  });

  it("rejects suspended registration", () => {
    expect(
      getRegistrationAvailability(
        {
          ...edition,
          registrationEnabled: false,
        },
        withinWindow
      )
    ).toBe("SUSPENDED");
  });

  it("rejects closed registration", () => {
    expect(
      getRegistrationAvailability(
        {
          ...edition,
          status: "REGISTRATION_CLOSED",
        },
        withinWindow
      )
    ).toBe("STATUS_CLOSED");
  });

  it("rejects registration before opening", () => {
    expect(
      getRegistrationAvailability(
        edition,
        Date.parse(
          "2026-12-31T23:59:59.000Z"
        )
      )
    ).toBe("NOT_STARTED");
  });

  it("permits registration at the opening boundary", () => {
    expect(
      getRegistrationAvailability(
        edition,
        Date.parse(
          "2027-01-01T00:00:00.000Z"
        )
      )
    ).toBe("AVAILABLE");
  });

  it("rejects registration at the closing boundary", () => {
    expect(
      getRegistrationAvailability(
        edition,
        Date.parse(
          "2027-02-01T00:00:00.000Z"
        )
      )
    ).toBe("DEADLINE_PASSED");
  });

  it("rejects registration without dates", () => {
    expect(
      getRegistrationAvailability(
        {
          ...edition,
          registrationOpensAt: null,
        },
        withinWindow
      )
    ).toBe("DATES_NOT_CONFIGURED");
  });

  it("handles missing current edition", () => {
    expect(
      getRegistrationAvailability(
        null,
        withinWindow
      )
    ).toBe("NO_CURRENT_EDITION");
  });
});

describe("Championship lifecycle", () => {
  it("allows closed registration to reopen", () => {
    expect(
      CHAMPIONSHIP_STATUS_TRANSITIONS
        .REGISTRATION_CLOSED
    ).toContain("REGISTRATION_OPEN");
  });

  it("prevents archived editions from reopening", () => {
    expect(
      CHAMPIONSHIP_STATUS_TRANSITIONS.ARCHIVED
    ).toEqual(["ARCHIVED"]);
  });

  it("finds the current edition", () => {
    expect(
      getCurrentChampionshipEdition([edition])
    ).toEqual(edition);
  });
});

describe("WAT registration timestamps", () => {
  it("converts UTC into WAT", () => {
    expect(
      toWatDateTimeInput(
        "2027-01-01T00:00:00.000Z"
      )
    ).toBe("2027-01-01T01:00:00");
  });

  it("converts WAT into UTC", () => {
    expect(
      fromWatDateTimeInput(
        "2027-01-01T01:00"
      )
    ).toBe("2027-01-01T00:00:00.000Z");
  });

  it("handles an empty date", () => {
    expect(
      fromWatDateTimeInput("")
    ).toBeNull();
  });
});