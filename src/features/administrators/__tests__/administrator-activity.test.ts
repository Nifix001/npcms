import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorActivityFiltersSchema,
  administratorActivityRecordSchema,
  administratorActivityResultSchema,
} from "../schemas/administrator-activity.schema";

import {
  ADMINISTRATOR_ACTIVITY_TYPES,
} from "../constants/administrator-activity.constants";


describe(
  "Administrator activity filters",
  () => {

    it("provides default filters", () => {

      expect(

        administratorActivityFiltersSchema
          .parse({})

      ).toEqual({

        search: "",

        activityType: "ALL",

        page: 1,

        pageSize: 20,

      });

    });


    it("trims search values", () => {

      const result =
        administratorActivityFiltersSchema
          .parse({

            search: "  Ondo Admin  ",

          });

      expect(result.search)
        .toBe("Ondo Admin");

    });


    it.each(
      ADMINISTRATOR_ACTIVITY_TYPES
    )(
      "accepts activity type %s",
      (activityType) => {

        expect(

          administratorActivityFiltersSchema
            .safeParse({

              activityType,

            })
            .success

        ).toBe(true);

      }
    );


    it("rejects invalid activity types", () => {

      expect(

        administratorActivityFiltersSchema
          .safeParse({

            activityType: "INVALID_ACTIVITY",

          })
          .success

      ).toBe(false);

    });


    it("rejects page zero", () => {

      expect(

        administratorActivityFiltersSchema
          .safeParse({

            page: 0,

          })
          .success

      ).toBe(false);

    });


    it("rejects oversized pages", () => {

      expect(

        administratorActivityFiltersSchema
          .safeParse({

            pageSize: 101,

          })
          .success

      ).toBe(false);

    });


    it("rejects excessive search lengths", () => {

      expect(

        administratorActivityFiltersSchema
          .safeParse({

            search: "A".repeat(101),

          })
          .success

      ).toBe(false);

    });


    it("rejects client-supplied authorization scope", () => {

      expect(

        administratorActivityFiltersSchema
          .safeParse({

            role: "SUPER_ADMIN",

            stateId:
              "11111111-1111-4111-8111-111111111111",

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator activity records",
  () => {

    const record = {

      id:
        "11111111-1111-4111-8111-111111111111",

      activityType:
        "PROFILE_UPDATED",

      actorUserId:
        "22222222-2222-4222-8222-222222222222",

      actorName:
        "Test Administrator",

      actorRole:
        "STATE_ADMIN",

      targetUserId:
        "22222222-2222-4222-8222-222222222222",

      targetName:
        "Test Administrator",

      targetRole:
        "STATE_ADMIN",

      targetStateName:
        "Ondo",

      previousTargetStateName:
        "Ondo",

      sourceTable:
        "profiles",

      details: {

        field: "full_name",

      },

      createdAt:
        "2026-12-28T12:00:00+00:00",

    };


    it("accepts valid activity records", () => {

      expect(

        administratorActivityRecordSchema
          .safeParse(record)
          .success

      ).toBe(true);

    });


    it("accepts an unattributed database event", () => {

      expect(

        administratorActivityRecordSchema
          .safeParse({

            ...record,

            actorUserId: null,

            actorName: null,

            actorRole: null,

          })
          .success

      ).toBe(true);

    });


    it("rejects invalid source tables", () => {

      expect(

        administratorActivityRecordSchema
          .safeParse({

            ...record,

            sourceTable: "auth.users",

          })
          .success

      ).toBe(false);

    });


    it("rejects unexpected top-level sensitive fields", () => {

      expect(

        administratorActivityRecordSchema
          .safeParse({

            ...record,

            password: "unexpected-value",

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator activity response",
  () => {

    const response = {

      records: [],

      total: 0,

      page: 1,

      pageSize: 20,

      summary: {

        total: 0,

        invitations: 0,

        assignmentChanges: 0,

        accountStatusChanges: 0,

        profileUpdates: 0,

        last24Hours: 0,

      },

    };


    it("accepts an empty activity response", () => {

      expect(

        administratorActivityResultSchema
          .safeParse(response)
          .success

      ).toBe(true);

    });


    it("rejects negative totals", () => {

      expect(

        administratorActivityResultSchema
          .safeParse({

            ...response,

            total: -1,

          })
          .success

      ).toBe(false);

    });


    it("rejects filtered totals exceeding scoped totals", () => {

      expect(

        administratorActivityResultSchema
          .safeParse({

            ...response,

            total: 10,

          })
          .success

      ).toBe(false);

    });


    it("rejects invalid summary counts", () => {

      expect(

        administratorActivityResultSchema
          .safeParse({

            ...response,

            summary: {

              ...response.summary,

              invitations: -1,

            },

          })
          .success

      ).toBe(false);

    });

  }
);