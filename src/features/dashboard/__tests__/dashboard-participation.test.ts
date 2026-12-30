import {
  describe,
  expect,
  it,
} from "vitest";

import {
  dashboardParticipationFiltersSchema,
  dashboardParticipationSchema,
} from "../schemas/dashboard-participation.schema";

import {
  getParticipationRate,
  formatParticipationRate,
  sortParticipation,
  getTopParticipation,
  filterParticipationByName,
} from "../utils/dashboard-participation.utils";

import type {
  DashboardParticipation,
} from "../types/dashboard-participation.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const STATE_ONE =
  "10000000-0000-4000-8000-000000000001";

const STATE_TWO =
  "10000000-0000-4000-8000-000000000002";

const SCHOOL_ONE =
  "20000000-0000-4000-8000-000000000001";

const SCHOOL_TWO =
  "20000000-0000-4000-8000-000000000002";

const SPORT_ONE =
  "30000000-0000-4000-8000-000000000001";

const SPORT_TWO =
  "30000000-0000-4000-8000-000000000002";

function createParticipation():
  DashboardParticipation {
  return {
    editionId: EDITION_ID,

    stateId: null,

    summary: {
      totalParticipants: 100,

      totalStates: 2,

      participatingStates: 2,

      statesWithoutParticipants: 0,

      activeSchools: 5,

      participatingSchools: 2,

      sportsRepresented: 2,

      sportEntries: 150,

      participantsWithSports: 90,
    },

    states: [
      {
        id: STATE_ONE,

        name: "Ondo",

        code: "ON",

        isActive: true,

        participants: 60,

        verified: 45,

        activeSchools: 3,

        participatingSchools: 1,
      },
      {
        id: STATE_TWO,

        name: "Lagos",

        code: "LA",

        isActive: true,

        participants: 40,

        verified: 35,

        activeSchools: 2,

        participatingSchools: 1,
      },
    ],

    schools: [
      {
        id: SCHOOL_ONE,

        name: "Ondo School",

        code: "ON-001",

        stateId: STATE_ONE,

        stateName: "Ondo",

        isArchived: false,

        participants: 60,

        verified: 45,
      },
      {
        id: SCHOOL_TWO,

        name: "Lagos School",

        code: "LA-001",

        stateId: STATE_TWO,

        stateName: "Lagos",

        isArchived: false,

        participants: 40,

        verified: 35,
      },
    ],

    sports: [
      {
        id: SPORT_ONE,

        name: "Football",

        entries: 80,

        participants: 70,

        verified: 55,
      },
      {
        id: SPORT_TWO,

        name: "Athletics",

        entries: 70,

        participants: 50,

        verified: 40,
      },
    ],

    generatedAt:
      "2026-12-30T18:00:00Z",
  };
}

describe("Participation filters", () => {
  it("accepts national scope", () => {
    expect(
      dashboardParticipationFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,
      }).success
    ).toBe(true);
  });

  it("accepts state scope", () => {
    expect(
      dashboardParticipationFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: STATE_ONE,
      }).success
    ).toBe(true);
  });

  it("rejects invalid state IDs", () => {
    expect(
      dashboardParticipationFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied authorization roles", () => {
    expect(
      dashboardParticipationFiltersSchema.safeParse({
        editionId: EDITION_ID,

        stateId: null,

        role: "SUPER_ADMIN",
      }).success
    ).toBe(false);
  });
});

describe("Participation response validation", () => {
  it("accepts valid national participation", () => {
    expect(
      dashboardParticipationSchema.safeParse(
        createParticipation()
      ).success
    ).toBe(true);
  });

  it("allows overlapping sport participants", () => {
    const data = createParticipation();

    expect(
      data.sports.reduce(
        (sum, sport) => sum + sport.participants,
        0
      )
    ).toBeGreaterThan(
      data.summary.totalParticipants
    );

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });

  it("rejects inconsistent state totals", () => {
    const data = createParticipation();

    data.summary.totalStates = 3;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent participant totals", () => {
    const data = createParticipation();

    data.states[0].participants = 70;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects duplicate state identifiers", () => {
    const data = createParticipation();

    data.states[1].id = STATE_ONE;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects verification counts above registrations", () => {
    const data = createParticipation();

    data.states[0].verified = 80;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent school counts", () => {
    const data = createParticipation();

    data.summary.participatingSchools = 3;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects schools outside the returned state scope", () => {
    const data = createParticipation();

    data.schools[0].stateId =
      "40000000-0000-4000-8000-000000000001";

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects invalid state-scoped responses", () => {
    const data = createParticipation();

    data.stateId = STATE_ONE;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects inconsistent sport entry totals", () => {
    const data = createParticipation();

    data.summary.sportEntries = 200;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects sport participant counts above entries", () => {
    const data = createParticipation();

    data.sports[0].participants = 85;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("rejects impossible unique sport participant counts", () => {
    const data = createParticipation();

    data.summary.participantsWithSports = 120;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(false);
  });

  it("accepts archived schools with participants", () => {
    const data = createParticipation();

    data.schools[0].isArchived = true;

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });

  it("accepts an empty edition", () => {
    const data = createParticipation();

    data.summary = {
      totalParticipants: 0,

      totalStates: 2,

      participatingStates: 0,

      statesWithoutParticipants: 2,

      activeSchools: 5,

      participatingSchools: 0,

      sportsRepresented: 0,

      sportEntries: 0,

      participantsWithSports: 0,
    };

    data.states = data.states.map(
      (state) => ({
        ...state,

        participants: 0,

        verified: 0,

        participatingSchools: 0,
      })
    );

    data.schools = [];

    data.sports = [];

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });

  it("accepts a valid assigned-state response", () => {
    const data = createParticipation();

    data.stateId = STATE_ONE;

    data.states = [data.states[0]];

    data.schools = [data.schools[0]];

    data.sports = [
      {
        ...data.sports[0],

        entries: 50,

        participants: 50,

        verified: 40,
      },
    ];

    data.summary = {
      totalParticipants: 60,

      totalStates: 1,

      participatingStates: 1,

      statesWithoutParticipants: 0,

      activeSchools: 3,

      participatingSchools: 1,

      sportsRepresented: 1,

      sportEntries: 50,

      participantsWithSports: 50,
    };

    expect(
      dashboardParticipationSchema.safeParse(
        data
      ).success
    ).toBe(true);
  });
});

describe("Participation utilities", () => {
  it("calculates verification rates", () => {
    expect(
      getParticipationRate(45, 60)
    ).toBe(75);
  });

  it("rounds rates to one decimal place", () => {
    expect(
      getParticipationRate(2, 3)
    ).toBe(66.7);
  });

  it("handles zero participants", () => {
    expect(
      getParticipationRate(0, 0)
    ).toBeNull();

    expect(
      formatParticipationRate(0, 0)
    ).toBe("N/A");
  });

  it("sorts by participant volume", () => {
    const records =
      createParticipation().states;

    expect(
      sortParticipation(records)[0].name
    ).toBe("Ondo");
  });

  it("sorts by verified participants", () => {
    const records =
      createParticipation().states;

    expect(
      sortParticipation(
        records,
        "VERIFIED"
      )[0].name
    ).toBe("Ondo");
  });

  it("sorts by verification rate", () => {
    const records =
      createParticipation().states;

    expect(
      sortParticipation(
        records,
        "VERIFICATION_RATE"
      )[0].name
    ).toBe("Lagos");
  });

  it("sorts alphabetically", () => {
    const records =
      createParticipation().states;

    expect(
      sortParticipation(
        records,
        "NAME"
      )[0].name
    ).toBe("Lagos");
  });

  it("does not mutate the original records", () => {
    const records =
      createParticipation().states;

    sortParticipation(records, "NAME");

    expect(records[0].name).toBe("Ondo");
  });

  it("limits ranking results", () => {
    expect(
      getTopParticipation(
        createParticipation().states,
        1
      )
    ).toHaveLength(1);
  });

  it("excludes zero-registration states from charts", () => {
    const records =
      createParticipation().states;

    records[0].participants = 0;

    records[0].verified = 0;

    expect(
      getTopParticipation(records)
    ).toHaveLength(1);
  });

  it("supports case-insensitive search", () => {
    expect(
      filterParticipationByName(
        createParticipation().schools,
        "ONDO"
      )
    ).toHaveLength(1);
  });

  it("returns all records for an empty search", () => {
    expect(
      filterParticipationByName(
        createParticipation().schools,
        " "
      )
    ).toHaveLength(2);
  });
});