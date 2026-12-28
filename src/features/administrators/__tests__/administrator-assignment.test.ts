import {
  describe,
  expect,
  it,
} from "vitest";

import {
  administratorAssignmentRequestSchema,
  administratorAssignmentSchema,
  administratorAssignmentResultSchema,
  administratorAssignmentHistoryRecordSchema,
} from "../schemas/administrator-assignment.schema";

import {
  canChangeAdministratorAssignment,
} from "../utils/administrator-management-permissions";

import type {
  AdministratorManagementActor,
  AdministratorManagementTarget,
} from "../types/administrator-management.types";


const REQUEST_ID =
  "11111111-1111-4111-8111-111111111111";

const USER_ID =
  "22222222-2222-4222-8222-222222222222";

const ONDO_ID =
  "33333333-3333-4333-8333-333333333333";

const LAGOS_ID =
  "44444444-4444-4444-8444-444444444444";

const ACTOR_ID =
  "55555555-5555-4555-8555-555555555555";

const HISTORY_ID =
  "66666666-6666-4666-8666-666666666666";


const validRequest = {
  requestId: REQUEST_ID,

  userId: USER_ID,

  role: "STATE_ADMIN",

  stateId: LAGOS_ID,

  expectedVersion: 1,

  reason: "Administrative reassignment",
};


describe(
  "Administrator assignment request validation",
  () => {
    it("accepts a valid state transfer", () => {
      expect(
        administratorAssignmentRequestSchema
          .safeParse(validRequest)
          .success
      ).toBe(true);
    });

    it("accepts a valid national promotion", () => {
      expect(
        administratorAssignmentRequestSchema
          .safeParse({
            ...validRequest,

            role: "NATIONAL_ADMIN",

            stateId: null,
          })
          .success
      ).toBe(true);
    });

    it("trims assignment reasons", () => {
      const result =
        administratorAssignmentRequestSchema.parse({
          ...validRequest,

          reason: "  State transfer  ",
        });

      expect(
        result.reason
      ).toBe("State transfer");
    });

    it.each([
      {
        role: "SUPER_ADMIN",

        stateId: null,
      },

      {
        role: "STATE_ADMIN",

        stateId: null,
      },

      {
        role: "NATIONAL_ADMIN",

        stateId: ONDO_ID,
      },

      {
        stateId: "invalid",
      },

      {
        expectedVersion: 0,
      },

      {
        expectedVersion: -1,
      },

      {
        expectedVersion: 1.5,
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
        requestId: "invalid",
      },

      {
        actorId: ACTOR_ID,
      },

      {
        isActive: true,
      },

      {
        bypassAuthorization: true,
      },
    ])(
      "rejects invalid request %j",

      (changes) => {
        expect(
          administratorAssignmentRequestSchema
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
  "Administrator assignment authorization",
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

        stateId: ONDO_ID,

        isActive: true,
      };

    it("allows national administrators to transfer state administrators", () => {
      expect(
        canChangeAdministratorAssignment(
          nationalAdmin,

          stateAdmin,

          {
            role: "STATE_ADMIN",

            stateId: LAGOS_ID,
          }
        )
      ).toBe(true);
    });

    it("denies national administrators promoting state administrators", () => {
      expect(
        canChangeAdministratorAssignment(
          nationalAdmin,

          stateAdmin,

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(false);
    });

    it("allows super administrators to promote state administrators", () => {
      expect(
        canChangeAdministratorAssignment(
          {
            ...nationalAdmin,

            role: "SUPER_ADMIN",
          },

          stateAdmin,

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(true);
    });

    it("denies self-reassignment", () => {
      expect(
        canChangeAdministratorAssignment(
          nationalAdmin,

          {
            ...stateAdmin,

            id: nationalAdmin.id,
          },

          {
            role: "STATE_ADMIN",

            stateId: LAGOS_ID,
          }
        )
      ).toBe(false);
    });

    it("denies management of super administrators", () => {
      expect(
        canChangeAdministratorAssignment(
          {
            ...nationalAdmin,

            role: "SUPER_ADMIN",
          },

          {
            ...stateAdmin,

            role: "SUPER_ADMIN",

            stateId: null,
          },

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(false);
    });
  }
);


describe(
  "Administrator assignment response validation",
  () => {
    const assignment = {
      userId: USER_ID,

      fullName: "Test Administrator",

      role: "STATE_ADMIN",

      stateId: ONDO_ID,

      stateName: "Ondo",

      assignmentVersion: 1,

      profileActive: true,

      membershipActive: true,

      hasPendingInvitation: false,
    };

    it("accepts a valid assignment", () => {
      expect(
        administratorAssignmentSchema
          .safeParse(assignment)
          .success
      ).toBe(true);
    });

    it("rejects invalid role and state combinations", () => {
      expect(
        administratorAssignmentSchema
          .safeParse({
            ...assignment,

            role: "NATIONAL_ADMIN",
          })
          .success
      ).toBe(false);
    });

    it("accepts a successful assignment result", () => {
      expect(
        administratorAssignmentResultSchema
          .safeParse({
            historyId: HISTORY_ID,

            userId: USER_ID,

            role: "STATE_ADMIN",

            stateId: LAGOS_ID,

            assignmentVersion: 2,

            reused: false,
          })
          .success
      ).toBe(true);
    });
  }
);


describe(
  "Administrator assignment history validation",
  () => {
    const validHistory = {
      id: HISTORY_ID,

      userId: USER_ID,

      previousRole: "STATE_ADMIN",

      previousStateId: ONDO_ID,

      previousStateName: "Ondo",

      newRole: "STATE_ADMIN",

      newStateId: LAGOS_ID,

      newStateName: "Lagos",

      previousVersion: 1,

      newVersion: 2,

      reason: "State reassignment",

      changedBy: ACTOR_ID,

      changedByName: "National Administrator",

      createdAt:
        "2026-12-28T12:00:00+00:00",
    };

    it("accepts valid assignment history", () => {
      expect(
        administratorAssignmentHistoryRecordSchema
          .safeParse(validHistory)
          .success
      ).toBe(true);
    });

    it("rejects invalid version sequences", () => {
      expect(
        administratorAssignmentHistoryRecordSchema
          .safeParse({
            ...validHistory,

            newVersion: 4,
          })
          .success
      ).toBe(false);
    });

    it("rejects unchanged assignments", () => {
      expect(
        administratorAssignmentHistoryRecordSchema
          .safeParse({
            ...validHistory,

            newStateId: ONDO_ID,
          })
          .success
      ).toBe(false);
    });

    it("rejects self-management history", () => {
      expect(
        administratorAssignmentHistoryRecordSchema
          .safeParse({
            ...validHistory,

            changedBy: USER_ID,
          })
          .success
      ).toBe(false);
    });
  }
);