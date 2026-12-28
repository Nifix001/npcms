import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorAccountStatusDetailsSchema,
  administratorStatusChangeRequestSchema,
  administratorStatusChangeResultSchema,
  administratorStatusHistoryRecordSchema,
} from "../schemas/administrator-status.schema";

import {
  canManageAdministrator,
} from "../utils/administrator-management-permissions";

import type {
  AdministratorManagementActor,
  AdministratorManagementTarget,
} from "../types/administrator-management.types";


const REQUEST_ID =
  "11111111-1111-4111-8111-111111111111";

const USER_ID =
  "22222222-2222-4222-8222-222222222222";

const ACTOR_ID =
  "33333333-3333-4333-8333-333333333333";

const STATE_ID =
  "44444444-4444-4444-8444-444444444444";

const HISTORY_ID =
  "55555555-5555-4555-8555-555555555555";


const validRequest = {

  requestId: REQUEST_ID,

  userId: USER_ID,

  active: false,

  expectedStatusVersion: 1,

  expectedAssignmentVersion: 1,

  reason: "Temporary suspension",

};


describe(
  "Administrator status request validation",
  () => {

    it("accepts a valid deactivation request", () => {

      expect(

        administratorStatusChangeRequestSchema
          .safeParse(validRequest)
          .success

      ).toBe(true);

    });


    it("accepts a valid activation request", () => {

      expect(

        administratorStatusChangeRequestSchema
          .safeParse({

            ...validRequest,

            active: true,

            reason: "Administrative reinstatement",

          })
          .success

      ).toBe(true);

    });


    it("trims the reason", () => {

      const result =
        administratorStatusChangeRequestSchema
          .parse({

            ...validRequest,

            reason: "  Security review  ",

          });

      expect(result.reason)
        .toBe("Security review");

    });


    it.each([

      {
        active: "false",
      },

      {
        active: null,
      },

      {
        userId: "invalid",
      },

      {
        requestId: "invalid",
      },

      {
        expectedStatusVersion: 0,
      },

      {
        expectedStatusVersion: -1,
      },

      {
        expectedStatusVersion: 1.5,
      },

      {
        expectedAssignmentVersion: 0,
      },

      {
        reason: "",
      },

      {
        reason: "   ",
      },

      {
        reason: "A".repeat(501),
      },

      {
        actorId: ACTOR_ID,
      },

      {
        bypassAuthorization: true,
      },

      {
        role: "SUPER_ADMIN",
      },

    ])(
      "rejects invalid status request %j",
      (changes) => {

        expect(

          administratorStatusChangeRequestSchema
            .safeParse({

              ...validRequest,

              ...changes,

            })
            .success

        ).toBe(false);

      }
    );

  }
);


describe(
  "Administrator account status validation",
  () => {

    const validAccount = {

      userId: USER_ID,

      fullName: "Test Administrator",

      role: "STATE_ADMIN",

      stateId: STATE_ID,

      stateName: "Ondo",

      profileActive: true,

      membershipActive: true,

      statusVersion: 1,

      assignmentVersion: 1,

      canActivate: true,

      hasUnresolvedInvitation: false,

    };


    it("accepts valid account details", () => {

      expect(

        administratorAccountStatusDetailsSchema
          .safeParse(validAccount)
          .success

      ).toBe(true);

    });


    it("accepts inactive account details", () => {

      expect(

        administratorAccountStatusDetailsSchema
          .safeParse({

            ...validAccount,

            profileActive: false,

            membershipActive: false,

          })
          .success

      ).toBe(true);

    });


    it("allows inconsistent flags to be displayed for review", () => {

      expect(

        administratorAccountStatusDetailsSchema
          .safeParse({

            ...validAccount,

            membershipActive: false,

          })
          .success

      ).toBe(true);

    });


    it("rejects super administrator targets", () => {

      expect(

        administratorAccountStatusDetailsSchema
          .safeParse({

            ...validAccount,

            role: "SUPER_ADMIN",

            stateId: null,

            stateName: null,

          })
          .success

      ).toBe(false);

    });


    it("rejects invalid state assignments", () => {

      expect(

        administratorAccountStatusDetailsSchema
          .safeParse({

            ...validAccount,

            stateId: null,

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator status result validation",
  () => {

    it("accepts a valid status change result", () => {

      expect(

        administratorStatusChangeResultSchema
          .safeParse({

            historyId: HISTORY_ID,

            userId: USER_ID,

            active: false,

            statusVersion: 2,

            reused: false,

          })
          .success

      ).toBe(true);

    });


    it("rejects invalid result versions", () => {

      expect(

        administratorStatusChangeResultSchema
          .safeParse({

            historyId: HISTORY_ID,

            userId: USER_ID,

            active: false,

            statusVersion: 1,

            reused: false,

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator status history validation",
  () => {

    const validHistory = {

      id: HISTORY_ID,

      userId: USER_ID,

      previousActive: true,

      newActive: false,

      previousVersion: 1,

      newVersion: 2,

      reason: "Temporary suspension",

      changedBy: ACTOR_ID,

      changedByName: "National Administrator",

      createdAt:
        "2026-12-28T12:00:00+00:00",

    };


    it("accepts valid status history", () => {

      expect(

        administratorStatusHistoryRecordSchema
          .safeParse(validHistory)
          .success

      ).toBe(true);

    });


    it("rejects unchanged account status", () => {

      expect(

        administratorStatusHistoryRecordSchema
          .safeParse({

            ...validHistory,

            newActive: true,

          })
          .success

      ).toBe(false);

    });


    it("rejects invalid version transitions", () => {

      expect(

        administratorStatusHistoryRecordSchema
          .safeParse({

            ...validHistory,

            newVersion: 5,

          })
          .success

      ).toBe(false);

    });


    it("rejects self-management history", () => {

      expect(

        administratorStatusHistoryRecordSchema
          .safeParse({

            ...validHistory,

            changedBy: USER_ID,

          })
          .success

      ).toBe(false);

    });

  }
);


describe(
  "Administrator status management permissions",
  () => {

    const nationalAdmin:
      AdministratorManagementActor = {

        id: ACTOR_ID,

        role: "NATIONAL_ADMIN",

        stateId: null,

        isActive: true,

      };


    const stateAdmin:
      AdministratorManagementTarget = {

        id: USER_ID,

        role: "STATE_ADMIN",

        stateId: STATE_ID,

        isActive: true,

      };


    it("allows national administrators to manage state administrators", () => {

      expect(

        canManageAdministrator(
          nationalAdmin,
          stateAdmin
        )

      ).toBe(true);

    });


    it("allows management of inactive state administrators", () => {

      expect(

        canManageAdministrator(
          nationalAdmin,

          {
            ...stateAdmin,

            isActive: false,
          }
        )

      ).toBe(true);

    });


    it("denies inactive actors", () => {

      expect(

        canManageAdministrator(

          {
            ...nationalAdmin,

            isActive: false,
          },

          stateAdmin

        )

      ).toBe(false);

    });


    it("denies national administrators managing national administrators", () => {

      expect(

        canManageAdministrator(

          nationalAdmin,

          {
            ...stateAdmin,

            role: "NATIONAL_ADMIN",

            stateId: null,
          }

        )

      ).toBe(false);

    });


    it("allows super administrators to manage national administrators", () => {

      expect(

        canManageAdministrator(

          {
            ...nationalAdmin,

            role: "SUPER_ADMIN",
          },

          {
            ...stateAdmin,

            role: "NATIONAL_ADMIN",

            stateId: null,
          }

        )

      ).toBe(true);

    });


    it("denies self-management", () => {

      expect(

        canManageAdministrator(

          nationalAdmin,

          {
            ...stateAdmin,

            id: ACTOR_ID,
          }

        )

      ).toBe(false);

    });


    it("protects super administrator accounts", () => {

      expect(

        canManageAdministrator(

          {
            ...nationalAdmin,

            role: "SUPER_ADMIN",
          },

          {
            ...stateAdmin,

            role: "SUPER_ADMIN",

            stateId: null,
          }

        )

      ).toBe(false);

    });

  }
);