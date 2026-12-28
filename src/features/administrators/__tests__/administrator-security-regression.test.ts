import {
  describe,
  expect,
  it,
} from "vitest";

import {
  canViewAdministrator,
  canManageAdministrator,
  canAssignAdministratorRole,
} from "../utils/administrator-management-permissions";

import type {
  AdministratorManagementActor,
  AdministratorManagementTarget,
} from "../types/administrator-management.types";

import {
  administratorRoleAssignmentSchema,
} from "../schemas/administrator-management.schema";

import {
  administratorInvitationSchema,
} from "../schemas/administrator-invitation.schema";

import {
  administratorActivityFiltersSchema,
} from "../schemas/administrator-activity.schema";

import {
  updateAdministratorProfileSchema,
  changeAdministratorPasswordSchema,
} from "@/features/profile/schemas/profile.schema";

const IDS = {

  SUPER:
    "10000000-0000-4000-8000-000000000001",

  NATIONAL:
    "10000000-0000-4000-8000-000000000002",

  NATIONAL_TWO:
    "10000000-0000-4000-8000-000000000003",

  STATE_ONDO:
    "10000000-0000-4000-8000-000000000004",

  STATE_ONDO_TWO:
    "10000000-0000-4000-8000-000000000005",

  STATE_LAGOS:
    "10000000-0000-4000-8000-000000000006",

  ONDO:
    "20000000-0000-4000-8000-000000000001",

  LAGOS:
    "20000000-0000-4000-8000-000000000002",

  REQUEST:
    "30000000-0000-4000-8000-000000000001",

} as const;

const superAdmin: AdministratorManagementActor = {

  id: IDS.SUPER,

  role: "SUPER_ADMIN",

  stateId: null,

  isActive: true,

};

const nationalAdmin: AdministratorManagementActor = {

  id: IDS.NATIONAL,

  role: "NATIONAL_ADMIN",

  stateId: null,

  isActive: true,

};

const secondNationalAdmin: AdministratorManagementTarget = {

  id: IDS.NATIONAL_TWO,

  role: "NATIONAL_ADMIN",

  stateId: null,

  isActive: true,

};

const ondoAdmin: AdministratorManagementActor = {

  id: IDS.STATE_ONDO,

  role: "STATE_ADMIN",

  stateId: IDS.ONDO,

  isActive: true,

};

const secondOndoAdmin: AdministratorManagementTarget = {

  id: IDS.STATE_ONDO_TWO,

  role: "STATE_ADMIN",

  stateId: IDS.ONDO,

  isActive: true,

};

const lagosAdmin: AdministratorManagementTarget = {

  id: IDS.STATE_LAGOS,

  role: "STATE_ADMIN",

  stateId: IDS.LAGOS,

  isActive: true,

};

describe(
  "Administrator directory authorization",
  () => {

    it("allows super admins to view national admins", () => {

      expect(
        canViewAdministrator(
          superAdmin,
          nationalAdmin
        )
      ).toBe(true);

    });

    it("allows super admins to view state admins", () => {

      expect(
        canViewAdministrator(
          superAdmin,
          ondoAdmin
        )
      ).toBe(true);

    });

    it("allows national admins to view state admins nationwide", () => {

      expect(
        canViewAdministrator(
          nationalAdmin,
          ondoAdmin
        )
      ).toBe(true);

      expect(
        canViewAdministrator(
          nationalAdmin,
          lagosAdmin
        )
      ).toBe(true);

    });

    it("allows state admins to view administrators in their state", () => {

      expect(
        canViewAdministrator(
          ondoAdmin,
          secondOndoAdmin
        )
      ).toBe(true);

    });

    it("denies cross-state directory access", () => {

      expect(
        canViewAdministrator(
          ondoAdmin,
          lagosAdmin
        )
      ).toBe(false);

    });

    it("denies state admins access to national accounts", () => {

      expect(
        canViewAdministrator(
          ondoAdmin,
          nationalAdmin
        )
      ).toBe(false);

    });

    it("denies inactive administrators directory access", () => {

      expect(
        canViewAdministrator(
          {
            ...nationalAdmin,
            isActive: false,
          },
          ondoAdmin
        )
      ).toBe(false);

    });

  }
);

describe(
  "Administrator management authorization",
  () => {

    it("allows super admins to manage national admins", () => {

      expect(
        canManageAdministrator(
          superAdmin,
          nationalAdmin
        )
      ).toBe(true);

    });

    it("allows super admins to manage state admins", () => {

      expect(
        canManageAdministrator(
          superAdmin,
          ondoAdmin
        )
      ).toBe(true);

    });

    it("allows national admins to manage state admins nationwide", () => {

      expect(
        canManageAdministrator(
          nationalAdmin,
          ondoAdmin
        )
      ).toBe(true);

      expect(
        canManageAdministrator(
          nationalAdmin,
          lagosAdmin
        )
      ).toBe(true);

    });

    it("prevents national admins from managing other national admins", () => {

      expect(
        canManageAdministrator(
          nationalAdmin,
          secondNationalAdmin
        )
      ).toBe(false);

    });

    it("prevents national admins from managing super admins", () => {

      expect(
        canManageAdministrator(
          nationalAdmin,
          superAdmin
        )
      ).toBe(false);

    });

    it("protects other super administrator accounts", () => {

      expect(
        canManageAdministrator(
          superAdmin,
          {
            ...superAdmin,
            id: IDS.NATIONAL_TWO,
          }
        )
      ).toBe(false);

    });

    it("prevents state admins from managing same-state administrators", () => {

      expect(
        canManageAdministrator(
          ondoAdmin,
          secondOndoAdmin
        )
      ).toBe(false);

    });

    it("prevents state admins from managing cross-state administrators", () => {

      expect(
        canManageAdministrator(
          ondoAdmin,
          lagosAdmin
        )
      ).toBe(false);

    });

    it.each([
      superAdmin,
      nationalAdmin,
      ondoAdmin,
    ])(
      "prevents self-management for $role",
      (actor) => {

        expect(
          canManageAdministrator(
            actor,
            actor
          )
        ).toBe(false);

      }
    );

    it("prevents inactive administrators from managing accounts", () => {

      expect(
        canManageAdministrator(
          {
            ...superAdmin,
            isActive: false,
          },
          nationalAdmin
        )
      ).toBe(false);

    });

  }
);

describe(
  "Administrator role assignment validation",
  () => {

    it("accepts valid state administrator assignments", () => {

      expect(
        administratorRoleAssignmentSchema.safeParse({

          role: "STATE_ADMIN",

          stateId: IDS.ONDO,

        }).success
      ).toBe(true);

    });

    it("rejects state administrators without a state", () => {

      expect(
        administratorRoleAssignmentSchema.safeParse({

          role: "STATE_ADMIN",

          stateId: null,

        }).success
      ).toBe(false);

    });

    it("rejects national administrators assigned to a state", () => {

      expect(
        administratorRoleAssignmentSchema.safeParse({

          role: "NATIONAL_ADMIN",

          stateId: IDS.ONDO,

        }).success
      ).toBe(false);

    });

    it("rejects super administrator assignment", () => {

      expect(
        administratorRoleAssignmentSchema.safeParse({

          role: "SUPER_ADMIN",

          stateId: null,

        }).success
      ).toBe(false);

    });

    it("rejects unexpected account status fields", () => {

      expect(
        administratorRoleAssignmentSchema.safeParse({

          role: "STATE_ADMIN",

          stateId: IDS.ONDO,

          isActive: true,

        }).success
      ).toBe(false);

    });

    it("exposes the existing assignment authorization utility", () => {

      expect(
        typeof canAssignAdministratorRole
      ).toBe("function");

    });

  }
);

describe("Administrator invitation security", () => {
  const validInvitation = {
    requestId: IDS.REQUEST,
    fullName: "Test Administrator",
    email: "administrator@example.com",
    role: "STATE_ADMIN",
    stateId: IDS.ONDO,
  };

  it("accepts a valid state administrator invitation", () => {
    expect(
      administratorInvitationSchema
        .safeParse(validInvitation)
        .success
    ).toBe(true);
  });

  it("rejects invitation-based super administrator creation", () => {
    expect(
      administratorInvitationSchema.safeParse({
        ...validInvitation,
        role: "SUPER_ADMIN",
        stateId: null,
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied activation status", () => {
    expect(
      administratorInvitationSchema.safeParse({
        ...validInvitation,
        isActive: true,
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied invitation actor", () => {
    expect(
      administratorInvitationSchema.safeParse({
        ...validInvitation,
        invitedBy: IDS.SUPER,
      }).success
    ).toBe(false);
  });
});

describe(
  "Personal profile security",
  () => {

    const validProfileUpdate = {

      requestId: IDS.REQUEST,

      fullName: "Updated Administrator",

      expectedFullName: "Previous Administrator",

    };

    it("accepts a valid personal profile update", () => {

      expect(
        updateAdministratorProfileSchema
          .safeParse(validProfileUpdate)
          .success
      ).toBe(true);

    });

    it("rejects attempts to update another user's profile", () => {

      expect(
        updateAdministratorProfileSchema.safeParse({

          ...validProfileUpdate,

          userId: IDS.SUPER,

        }).success
      ).toBe(false);

    });

    it("rejects role escalation through profile updates", () => {

      expect(
        updateAdministratorProfileSchema.safeParse({

          ...validProfileUpdate,

          role: "SUPER_ADMIN",

        }).success
      ).toBe(false);

    });

    it("rejects state reassignment through profile updates", () => {

      expect(
        updateAdministratorProfileSchema.safeParse({

          ...validProfileUpdate,

          stateId: IDS.LAGOS,

        }).success
      ).toBe(false);

    });

    it("rejects account activation through profile updates", () => {

      expect(
        updateAdministratorProfileSchema.safeParse({

          ...validProfileUpdate,

          isActive: true,

        }).success
      ).toBe(false);

    });

    it("rejects direct email modification", () => {

      expect(
        updateAdministratorProfileSchema.safeParse({

          ...validProfileUpdate,

          email: "changed@example.com",

        }).success
      ).toBe(false);

    });

  }
);

describe(
  "Administrator password security",
  () => {

    it("rejects passwords below the application minimum", () => {

      expect(
        changeAdministratorPasswordSchema.safeParse({

          currentPassword: "PreviousPassword123!",

          newPassword: "short",

          confirmPassword: "short",

        }).success
      ).toBe(false);

    });

    it("rejects mismatched password confirmation", () => {

      expect(
        changeAdministratorPasswordSchema.safeParse({

          currentPassword: "PreviousPassword123!",

          newPassword: "NewPassword12345!",

          confirmPassword: "DifferentPassword123!",

        }).success
      ).toBe(false);

    });

    it("rejects reuse of the current password", () => {

      expect(
        changeAdministratorPasswordSchema.safeParse({

          currentPassword: "PreviousPassword123!",

          newPassword: "PreviousPassword123!",

          confirmPassword: "PreviousPassword123!",

        }).success
      ).toBe(false);

    });

    it("rejects client-supplied target user IDs", () => {

      expect(
        changeAdministratorPasswordSchema.safeParse({

          currentPassword: "PreviousPassword123!",

          newPassword: "NewPassword12345!",

          confirmPassword: "NewPassword12345!",

          userId: IDS.SUPER,

        }).success
      ).toBe(false);

    });

  }
);

describe(
  "Administrator activity security",
  () => {

    it("rejects role overrides", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          role: "SUPER_ADMIN",

        }).success
      ).toBe(false);

    });

    it("rejects arbitrary target scope", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          targetUserId: IDS.SUPER,

        }).success
      ).toBe(false);

    });

    it("rejects arbitrary actor scope", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          actorUserId: IDS.SUPER,

        }).success
      ).toBe(false);

    });

    it("rejects excessive pagination requests", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          pageSize: 100000,

        }).success
      ).toBe(false);

    });

    it("rejects negative pagination values", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          page: -1,

        }).success
      ).toBe(false);

    });

    it("rejects unsupported activity types", () => {

      expect(
        administratorActivityFiltersSchema.safeParse({

          activityType: "DELETE_ACTIVITY",

        }).success
      ).toBe(false);

    });

  }
);