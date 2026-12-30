import {
  describe,
  expect,
  it,
} from "vitest";

import {
  dashboardFilterOptionsSchema,
} from "../schemas/dashboard-filter-options.schema";

import {
  getInitialDashboardFilters,
  normalizeDashboardFilters,
  areDashboardFiltersEqual,
  getSelectedDashboardEdition,
  getSelectedDashboardState,
} from "../utils/dashboard-filters.utils";

import type {
  DashboardFilterOptions,
} from "../types/dashboard-filter-options.types";

const EDITION_ID =
  "bd976438-b326-470a-a312-5a93d5a0d889";

const HISTORICAL_EDITION_ID =
  "ad976438-b326-470a-a312-5a93d5a0d889";

const ONDO_ID =
  "ef976438-b326-470a-a312-5a93d5a0d889";

const LAGOS_ID =
  "af976438-b326-470a-a312-5a93d5a0d889";

const UNKNOWN_ID =
  "cf976438-b326-470a-a312-5a93d5a0d889";

function createOptions(
  stateAdmin = false
): DashboardFilterOptions {
  return {
    canSelectState: !stateAdmin,

    assignedStateId: stateAdmin
      ? ONDO_ID
      : null,

    currentEditionId: EDITION_ID,

    editions: [
      {
        id: EDITION_ID,
        name: "National Principal Cup 2027",
        year: 2027,
        status: "REGISTRATION_OPEN",
        isCurrent: true,
      },
      {
        id: HISTORICAL_EDITION_ID,
        name: "National Principal Cup 2026",
        year: 2026,
        status: "COMPLETED",
        isCurrent: false,
      },
    ],

    states: stateAdmin
      ? [
          {
            id: ONDO_ID,
            name: "Ondo",
            isActive: true,
          },
        ]
      : [
          {
            id: ONDO_ID,
            name: "Ondo",
            isActive: true,
          },
          {
            id: LAGOS_ID,
            name: "Lagos",
            isActive: true,
          },
        ],
  };
}

describe("Dashboard filter options schema", () => {
  it("accepts national options", () => {
    expect(
      dashboardFilterOptionsSchema.safeParse(
        createOptions()
      ).success
    ).toBe(true);
  });

  it("accepts assigned-state options", () => {
    expect(
      dashboardFilterOptionsSchema.safeParse(
        createOptions(true)
      ).success
    ).toBe(true);
  });

  it("rejects multiple states for state administrators", () => {
    const options = createOptions(true);

    options.states.push({
      id: LAGOS_ID,
      name: "Lagos",
      isActive: true,
    });

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("rejects an incorrect assigned state", () => {
    const options = createOptions(true);

    options.assignedStateId = LAGOS_ID;

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("rejects duplicate state options", () => {
    const options = createOptions();

    options.states.push(
      options.states[0]
    );

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("rejects duplicate edition options", () => {
    const options = createOptions();

    options.editions.push(
      options.editions[0]
    );

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("rejects multiple current editions", () => {
    const options = createOptions();

    options.editions[1].isCurrent = true;

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("rejects an inconsistent current edition", () => {
    const options = createOptions();

    options.currentEditionId =
      HISTORICAL_EDITION_ID;

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });

  it("accepts no current edition", () => {
    const options = createOptions();

    options.currentEditionId = null;

    options.editions =
      options.editions.map(
        (edition) => ({
          ...edition,
          isCurrent: false,
        })
      );

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(true);
  });

  it("rejects national options with an assigned state", () => {
    const options = createOptions();

    options.assignedStateId = ONDO_ID;

    expect(
      dashboardFilterOptionsSchema.safeParse(
        options
      ).success
    ).toBe(false);
  });
});

describe("Dashboard filter initialization", () => {
  it("defaults national administrators to all states", () => {
    expect(
      getInitialDashboardFilters(
        createOptions()
      )
    ).toEqual({
      editionId: null,
      stateId: null,
    });
  });

  it("defaults state administrators to their state", () => {
    expect(
      getInitialDashboardFilters(
        createOptions(true)
      )
    ).toEqual({
      editionId: null,
      stateId: ONDO_ID,
    });
  });
});

describe("Dashboard filter normalization", () => {
  it("preserves authorized national filters", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: EDITION_ID,
          stateId: LAGOS_ID,
        },
        createOptions()
      )
    ).toEqual({
      editionId: EDITION_ID,
      stateId: LAGOS_ID,
    });
  });

  it("allows historical championship editions", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: HISTORICAL_EDITION_ID,
          stateId: null,
        },
        createOptions()
      ).editionId
    ).toBe(HISTORICAL_EDITION_ID);
  });

  it("normalizes unknown editions", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: UNKNOWN_ID,
          stateId: null,
        },
        createOptions()
      ).editionId
    ).toBeNull();
  });

  it("normalizes unknown national state filters", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: null,
          stateId: UNKNOWN_ID,
        },
        createOptions()
      ).stateId
    ).toBeNull();
  });

  it("prevents state administrators selecting another state", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: null,
          stateId: LAGOS_ID,
        },
        createOptions(true)
      ).stateId
    ).toBe(ONDO_ID);
  });

  it("prevents state administrators selecting national scope", () => {
    expect(
      normalizeDashboardFilters(
        {
          editionId: null,
          stateId: null,
        },
        createOptions(true)
      ).stateId
    ).toBe(ONDO_ID);
  });

  it("does not mutate the supplied filters", () => {
    const filters = {
      editionId: null,
      stateId: LAGOS_ID,
    };

    normalizeDashboardFilters(
      filters,
      createOptions(true)
    );

    expect(filters.stateId).toBe(LAGOS_ID);
  });
});

describe("Dashboard filter selection", () => {
  it("resolves the current championship", () => {
    expect(
      getSelectedDashboardEdition(
        {
          editionId: null,
          stateId: null,
        },
        createOptions()
      )?.id
    ).toBe(EDITION_ID);
  });

  it("resolves a historical championship", () => {
    expect(
      getSelectedDashboardEdition(
        {
          editionId: HISTORICAL_EDITION_ID,
          stateId: null,
        },
        createOptions()
      )?.id
    ).toBe(HISTORICAL_EDITION_ID);
  });

  it("returns null when no current edition exists", () => {
    const options = createOptions();

    options.currentEditionId = null;

    expect(
      getSelectedDashboardEdition(
        {
          editionId: null,
          stateId: null,
        },
        options
      )
    ).toBeNull();
  });

  it("resolves a selected state", () => {
    expect(
      getSelectedDashboardState(
        {
          editionId: null,
          stateId: LAGOS_ID,
        },
        createOptions()
      )?.name
    ).toBe("Lagos");
  });

  it("resolves the assigned state for state administrators", () => {
    expect(
      getSelectedDashboardState(
        {
          editionId: null,
          stateId: LAGOS_ID,
        },
        createOptions(true)
      )?.id
    ).toBe(ONDO_ID);
  });

  it("identifies equal filters", () => {
    expect(
      areDashboardFiltersEqual(
        {
          editionId: null,
          stateId: ONDO_ID,
        },
        {
          editionId: null,
          stateId: ONDO_ID,
        }
      )
    ).toBe(true);
  });

  it("identifies different state filters", () => {
    expect(
      areDashboardFiltersEqual(
        {
          editionId: null,
          stateId: ONDO_ID,
        },
        {
          editionId: null,
          stateId: LAGOS_ID,
        }
      )
    ).toBe(false);
  });
});