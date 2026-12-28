import {
  describe,
  expect,
  it,
} from "vitest";

import {
  canViewAdministrator,
  canManageAdministrator,
  canAssignAdministratorRole,
  canChangeAdministratorAssignment,
  canViewAdministratorsNationally,
  getAdministratorAccountStatus,
  hasValidAdministratorScope,
} from "../utils/administrator-management-permissions";

import {
  administratorRoleAssignmentSchema,
  administratorManagementAccessSchema,
  administratorUserIdSchema,
} from "../schemas/administrator-management.schema";

import type {
  AdministratorManagementActor,
  AdministratorManagementTarget,
} from "../types/administrator-management.types";

const ONDO_ID =
  "11111111-1111-4111-8111-111111111111";

const LAGOS_ID =
  "22222222-2222-4222-8222-222222222222";

const superAdmin: AdministratorManagementActor = {
  id: "33333333-3333-4333-8333-333333333333",

  role: "SUPER_ADMIN",

  stateId: null,

  isActive: true,
};

const nationalAdmin: AdministratorManagementActor = {
  id: "44444444-4444-4444-8444-444444444444",

  role: "NATIONAL_ADMIN",

  stateId: null,

  isActive: true,
};

const ondoAdmin: AdministratorManagementActor = {
  id: "55555555-5555-4555-8555-555555555555",

  role: "STATE_ADMIN",

  stateId: ONDO_ID,

  isActive: true,
};

const lagosAdmin: AdministratorManagementTarget = {
  id: "66666666-6666-4666-8666-666666666666",

  role: "STATE_ADMIN",

  stateId: LAGOS_ID,

  isActive: true,
};

const anotherOndoAdmin: AdministratorManagementTarget = {
  id: "77777777-7777-4777-8777-777777777777",

  role: "STATE_ADMIN",

  stateId: ONDO_ID,

  isActive: true,
};

describe(
  "Administrator scope validation",
  () => {
    it("accepts a valid super administrator", () => {
      expect(
        hasValidAdministratorScope(
          superAdmin
        )
      ).toBe(true);
    });

    it("rejects an inactive administrator", () => {
      expect(
        hasValidAdministratorScope({
          ...superAdmin,

          isActive: false,
        })
      ).toBe(false);
    });

    it("rejects a state administrator without a state", () => {
      expect(
        hasValidAdministratorScope({
          ...ondoAdmin,

          stateId: null,
        })
      ).toBe(false);
    });

    it("rejects a national administrator with a state", () => {
      expect(
        hasValidAdministratorScope({
          ...nationalAdmin,

          stateId: ONDO_ID,
        })
      ).toBe(false);
    });
  }
);

describe(
  "Administrator directory authorization",
  () => {
    it("allows national directory access", () => {
      expect(
        canViewAdministratorsNationally(
          superAdmin
        )
      ).toBe(true);

      expect(
        canViewAdministratorsNationally(
          nationalAdmin
        )
      ).toBe(true);
    });

    it("denies national access to state administrators", () => {
      expect(
        canViewAdministratorsNationally(
          ondoAdmin
        )
      ).toBe(false);
    });

    it("allows same-state administrator access", () => {
      expect(
        canViewAdministrator(
          ondoAdmin,

          anotherOndoAdmin
        )
      ).toBe(true);
    });

    it("denies cross-state administrator access", () => {
      expect(
        canViewAdministrator(
          ondoAdmin,

          lagosAdmin
        )
      ).toBe(false);
    });

    it("denies state access to national administrators", () => {
      expect(
        canViewAdministrator(
          ondoAdmin,

          nationalAdmin
        )
      ).toBe(false);
    });

    it("denies inactive administrators", () => {
      expect(
        canViewAdministrator(
          {
            ...nationalAdmin,

            isActive: false,
          },

          lagosAdmin
        )
      ).toBe(false);
    });
  }
);

describe(
  "Administrator management authorization",
  () => {
    it("allows super administrators to manage national administrators", () => {
      expect(
        canManageAdministrator(
          superAdmin,

          nationalAdmin
        )
      ).toBe(true);
    });

    it("allows national administrators to manage state administrators", () => {
      expect(
        canManageAdministrator(
          nationalAdmin,

          lagosAdmin
        )
      ).toBe(true);
    });

    it("denies management of super administrators", () => {
      expect(
        canManageAdministrator(
          nationalAdmin,

          superAdmin
        )
      ).toBe(false);
    });

    it("denies management of another super administrator", () => {
      expect(
        canManageAdministrator(
          superAdmin,

          {
            ...superAdmin,

            id: anotherOndoAdmin.id,
          }
        )
      ).toBe(false);
    });

    it("denies self-management", () => {
      expect(
        canManageAdministrator(
          nationalAdmin,

          nationalAdmin
        )
      ).toBe(false);
    });

    it("denies state administrators managing peers", () => {
      expect(
        canManageAdministrator(
          ondoAdmin,

          anotherOndoAdmin
        )
      ).toBe(false);
    });

    it("allows management of inactive state accounts", () => {
      expect(
        canManageAdministrator(
          nationalAdmin,

          {
            ...lagosAdmin,

            isActive: false,
          }
        )
      ).toBe(true);
    });
  }
);

describe(
  "Administrator role assignments",
  () => {
    it("allows super administrators to assign national roles", () => {
      expect(
        canAssignAdministratorRole(
          superAdmin,

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(true);
    });

    it("denies national administrators assigning national roles", () => {
      expect(
        canAssignAdministratorRole(
          nationalAdmin,

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(false);
    });

    it("allows national administrators assigning state roles", () => {
      expect(
        canAssignAdministratorRole(
          nationalAdmin,

          {
            role: "STATE_ADMIN",

            stateId: ONDO_ID,
          }
        )
      ).toBe(true);
    });

    it("denies state administrators assigning roles", () => {
      expect(
        canAssignAdministratorRole(
          ondoAdmin,

          {
            role: "STATE_ADMIN",

            stateId: ONDO_ID,
          }
        )
      ).toBe(false);
    });

    it("prevents national administrators promoting state administrators to national", () => {
      expect(
        canChangeAdministratorAssignment(
          nationalAdmin,

          ondoAdmin,

          {
            role: "NATIONAL_ADMIN",

            stateId: null,
          }
        )
      ).toBe(false);
    });

    it("prevents self-promotion", () => {
      expect(
        canChangeAdministratorAssignment(
          ondoAdmin,

          ondoAdmin,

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
  "Administrator assignment validation",
  () => {
    it("accepts a valid state assignment", () => {
      expect(
        administratorRoleAssignmentSchema.safeParse({
          role: "STATE_ADMIN",

          stateId: ONDO_ID,
        }).success
      ).toBe(true);
    });

    it.each([
      {
        role: "STATE_ADMIN",

        stateId: null,
      },

      {
        role: "STATE_ADMIN",

        stateId: "invalid",
      },

      {
        role: "NATIONAL_ADMIN",

        stateId: ONDO_ID,
      },

      {
        role: "SUPER_ADMIN",

        stateId: null,
      },

      {
        role: "UNKNOWN",

        stateId: null,
      },

      {
        role: "NATIONAL_ADMIN",

        stateId: null,

        bypassAuthorization: true,
      },
    ])(
      "rejects invalid assignment %j",

      (input) => {
        expect(
          administratorRoleAssignmentSchema
            .safeParse(input)
            .success
        ).toBe(false);
      }
    );

    it("rejects invalid administrator IDs", () => {
      expect(
        administratorUserIdSchema.safeParse({
          userId: "invalid",
        }).success
      ).toBe(false);
    });
  }
);

describe(
  "Administrator account status",
  () => {
    it.each([
      [true, true, "ACTIVE"],

      [true, false, "INACTIVE"],

      [false, true, "INACTIVE"],

      [false, false, "INACTIVE"],
    ] as const)(
      "resolves profile %s and membership %s to %s",

      (
        profileActive,

        membershipActive,

        expected
      ) => {
        expect(
          getAdministratorAccountStatus(
            profileActive,

            membershipActive
          )
        ).toBe(expected);
      }
    );
  }
);

describe(
  "Administrator access response validation",
  () => {
    const validAccess = {
      actorId: ondoAdmin.id,

      role: "STATE_ADMIN",

      stateId: ONDO_ID,

      canViewAdministrators: true,

      canViewNationally: false,

      canManageStateAdministrators: false,

      canManageNationalAdministrators: false,

      canManageSuperAdministrators: false,

      canManageOwnMembership: false,
    };

    it("accepts a valid state administrator response", () => {
      expect(
        administratorManagementAccessSchema
          .safeParse(validAccess)
          .success
      ).toBe(true);
    });

    it("rejects unexpected elevated permissions", () => {
      expect(
        administratorManagementAccessSchema
          .safeParse({
            ...validAccess,

            canManageNationalAdministrators:
              true,
          })
          .success
      ).toBe(false);
    });

    it("rejects super administrator management permissions", () => {
      expect(
        administratorManagementAccessSchema
          .safeParse({
            ...validAccess,

            canManageSuperAdministrators:
              true,
          })
          .success
      ).toBe(false);
    });

    it("rejects self-management permissions", () => {
      expect(
        administratorManagementAccessSchema
          .safeParse({
            ...validAccess,

            canManageOwnMembership: true,
          })
          .success
      ).toBe(false);
    });
  }
);