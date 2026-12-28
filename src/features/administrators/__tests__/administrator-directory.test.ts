import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorDirectoryFiltersSchema,
  administratorDirectoryItemSchema,
  administratorDirectoryResponseSchema,
  administratorDirectorySummarySchema,
} from "../schemas/administrator-directory.schema";

import {
  parseAdministratorDirectorySearchParams,
  buildAdministratorDirectoryUrl,
  hasAdministratorDirectoryFilters,
} from "../utils/administrator-directory-query";

import {
  ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,
} from "../constants/administrator-directory.constants";


const USER_ID =
  "11111111-1111-4111-8111-111111111111";

const STATE_ID =
  "22222222-2222-4222-8222-222222222222";

const TIMESTAMP =
  "2026-12-28T12:00:00+00:00";


describe(
  "Administrator directory query parsing",
  () => {

    it("uses defaults for an empty query", () => {

      expect(

        parseAdministratorDirectorySearchParams({})

      ).toEqual(

        ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS

      );

    });


    it("parses valid directory filters", () => {

      const result =
        parseAdministratorDirectorySearchParams({

          search: "  Ade  ",

          role: "STATE_ADMIN",

          state: STATE_ID,

          status: "ACTIVE",

          page: "2",

          pageSize: "50",

        });

      expect(result).toEqual({

        search: "Ade",

        role: "STATE_ADMIN",

        state: STATE_ID,

        status: "ACTIVE",

        page: 2,

        pageSize: 50,

      });

    });


    it("falls back for invalid query values", () => {

      const result =
        parseAdministratorDirectorySearchParams({

          role: "OWNER",

          state: "invalid-state",

          status: "DELETED",

          page: "-1",

          pageSize: "999",

        });

      expect(result).toEqual(

        ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS

      );

    });


    it("limits excessively long search queries", () => {

      const result =
        parseAdministratorDirectorySearchParams({

          search: "A".repeat(500),

        });

      expect(
        result.search.length
      ).toBe(100);

    });


    it("limits excessively large page numbers", () => {

      const result =
        parseAdministratorDirectorySearchParams({

          page: "50000",

        });

      expect(
        result.page
      ).toBe(10000);

    });


    it("handles repeated query parameters", () => {

      const result =
        parseAdministratorDirectorySearchParams({

          role: [
            "STATE_ADMIN",
            "SUPER_ADMIN",
          ],

          page: [
            "2",
            "3",
          ],

        });

      expect(
        result.role
      ).toBe("STATE_ADMIN");

      expect(
        result.page
      ).toBe(2);

    });


    it("rejects unsupported page sizes in strict validation", () => {

      expect(

        administratorDirectoryFiltersSchema
          .safeParse({

            ...ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,

            pageSize: 25,

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator directory URL generation",
  () => {

    it("omits default filters", () => {

      expect(

        buildAdministratorDirectoryUrl({

          ...ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,

        })

      ).toBe("/administrators");

    });


    it("preserves filters during pagination", () => {

      const filters =
        parseAdministratorDirectorySearchParams({

          search: "Ade",

          role: "STATE_ADMIN",

          status: "ACTIVE",

        });

      const url =
        buildAdministratorDirectoryUrl(

          filters,

          {
            page: 2,
          }

        );

      expect(url).toBe(

        "/administrators?search=Ade&role=STATE_ADMIN&status=ACTIVE&page=2"

      );

    });


    it("encodes special search characters", () => {

      const filters =
        parseAdministratorDirectorySearchParams({

          search: "a+b@example.com",

        });

      const url =
        buildAdministratorDirectoryUrl(
          filters
        );

      expect(url).toContain(

        "search=a%2Bb%40example.com"

      );

    });


    it("detects applied filters", () => {

      expect(

        hasAdministratorDirectoryFilters({

          ...ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,

          search: "Ondo",

        })

      ).toBe(true);

    });


    it("does not treat pagination as a search filter", () => {

      expect(

        hasAdministratorDirectoryFilters({

          ...ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,

          page: 2,

          pageSize: 50,

        })

      ).toBe(false);

    });

  }
);


const validAdministrator = {

  userId: USER_ID,

  fullName: "Test Administrator",

  email: "test@example.com",

  role: "STATE_ADMIN",

  stateId: STATE_ID,

  stateName: "Ondo",

  profileActive: true,

  membershipActive: true,

  assignmentVersion: 1,

  status: "ACTIVE",

  invitationStatus: null,

  invitationExpiresAt: null,

  hasUnresolvedInvitation: false,

  canManage: true,

  createdAt: TIMESTAMP,

  updatedAt: TIMESTAMP,

};


describe(
  "Administrator directory record validation",
  () => {

    it("accepts a valid state administrator", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse(
            validAdministrator
          )
          .success

      ).toBe(true);

    });


    it("rejects a state administrator without a state", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            stateId: null,

          })
          .success

      ).toBe(false);

    });


    it("rejects national administrators assigned to states", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            role: "NATIONAL_ADMIN",

          })
          .success

      ).toBe(false);

    });


    it("rejects manageable super administrators", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            role: "SUPER_ADMIN",

            stateId: null,

            stateName: null,

            canManage: true,

          })
          .success

      ).toBe(false);

    });


    it("rejects inconsistent active status", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            membershipActive: false,

          })
          .success

      ).toBe(false);

    });


    it("accepts a pending invitation account", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            profileActive: false,

            membershipActive: false,

            status: "INVITED",

            invitationStatus: "SENT",

            invitationExpiresAt: TIMESTAMP,

            hasUnresolvedInvitation: true,

          })
          .success

      ).toBe(true);

    });


    it("rejects invited accounts without a pending invitation", () => {

      expect(

        administratorDirectoryItemSchema
          .safeParse({

            ...validAdministrator,

            profileActive: false,

            membershipActive: false,

            status: "INVITED",

            invitationStatus: "ACCEPTED",

          })
          .success

      ).toBe(false);

    });

  }
);


const validSummary = {

  total: 1,

  active: 1,

  inactive: 0,

  invited: 0,

  superAdmins: 0,

  nationalAdmins: 0,

  stateAdmins: 1,

};


describe(
  "Administrator directory response validation",
  () => {

    const validResponse = {

      administrators: [
        validAdministrator,
      ],

      summary:
        validSummary,

      pagination: {

        page: 1,

        pageSize: 20,

        total: 1,

        totalPages: 1,

      },

      states: [

        {

          id: STATE_ID,

          name: "Ondo",

          isActive: true,

        },

      ],

    };


    it("accepts a valid directory response", () => {

      expect(

        administratorDirectoryResponseSchema
          .safeParse(
            validResponse
          )
          .success

      ).toBe(true);

    });


    it("rejects inconsistent summary totals", () => {

      expect(

        administratorDirectorySummarySchema
          .safeParse({

            ...validSummary,

            total: 5,

          })
          .success

      ).toBe(false);

    });


    it("rejects duplicate administrator records", () => {

      expect(

        administratorDirectoryResponseSchema
          .safeParse({

            ...validResponse,

            administrators: [

              validAdministrator,

              validAdministrator,

            ],

          })
          .success

      ).toBe(false);

    });


    it("rejects inconsistent pagination", () => {

      expect(

        administratorDirectoryResponseSchema
          .safeParse({

            ...validResponse,

            pagination: {

              ...validResponse.pagination,

              totalPages: 5,

            },

          })
          .success

      ).toBe(false);

    });


    it("accepts an empty filtered result", () => {

      expect(

        administratorDirectoryResponseSchema
          .safeParse({

            ...validResponse,

            administrators: [],

            pagination: {

              page: 1,

              pageSize: 20,

              total: 0,

              totalPages: 1,

            },

          })
          .success

      ).toBe(true);

    });

  }
);