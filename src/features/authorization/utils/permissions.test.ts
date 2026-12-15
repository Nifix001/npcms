
import { describe, expect, it } from "vitest";

import type { AdminProfile } from "@/types/auth.types";

import { PERMISSIONS } from "../constants/permissions";

import {
  hasPermission,
  canAccessStateCode,
  canVerifyStateCode,
  canAccessStateUuid,
  canVerifyStateUuid,
  canReviewParticipantVerificationStateUuid,
} from "./permissions";

const ONDO_UUID = "00000000-0000-4000-8000-000000000001";
const LAGOS_UUID = "00000000-0000-4000-8000-000000000002";

const ondoAdmin: AdminProfile = {
  id: "ondo-admin",
  fullName: "Ondo Administrator",
  email: "ondo@example.com",
  role: "STATE_ADMIN",
  stateId: "ON",
  stateUuid: ONDO_UUID,
  stateName: "Ondo",
  isActive: true,
};

const nationalAdmin: AdminProfile = {
  id: "national-admin",
  fullName: "National Administrator",
  email: "national@example.com",
  role: "NATIONAL_ADMIN",
  stateId: null,
  stateUuid: null,
  stateName: null,
  isActive: true,
};

const superAdmin: AdminProfile = {
  ...nationalAdmin,
  id: "super-admin",
  role: "SUPER_ADMIN",
};

describe("NPCMS role permissions", () => {
  describe("Participant verification", () => {
    const verificationPermissions = [
      PERMISSIONS.PARTICIPANTS_VERIFY,
      PERMISSIONS.PARTICIPANTS_REJECT,
      PERMISSIONS.PARTICIPANTS_REQUEST_CORRECTION,
    ] as const;

    it.each(verificationPermissions)(
      "allows STATE_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("STATE_ADMIN", permission)
        ).toBe(true);
      }
    );

    it.each(verificationPermissions)(
      "denies NATIONAL_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("NATIONAL_ADMIN", permission)
        ).toBe(false);
      }
    );

    it.each(verificationPermissions)(
      "denies SUPER_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("SUPER_ADMIN", permission)
        ).toBe(false);
      }
    );
  });

  describe("Biometric exemption permissions", () => {
    const exemptionPermissions = [
      PERMISSIONS.BIOMETRICS_APPROVE_EXEMPTION,
      PERMISSIONS.BIOMETRICS_REJECT_EXEMPTION,
    ] as const;

    it.each(exemptionPermissions)(
      "allows STATE_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("STATE_ADMIN", permission)
        ).toBe(true);
      }
    );

    it.each(exemptionPermissions)(
      "denies NATIONAL_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("NATIONAL_ADMIN", permission)
        ).toBe(false);
      }
    );

    it.each(exemptionPermissions)(
      "denies SUPER_ADMIN permission %s",
      (permission) => {
        expect(
          hasPermission("SUPER_ADMIN", permission)
        ).toBe(false);
      }
    );
  });

  describe("Sports and championship management", () => {
    it.each(["SUPER_ADMIN", "NATIONAL_ADMIN"] as const)(
      "allows %s to manage sports",
      (role) => {
        expect(
          hasPermission(role, PERMISSIONS.SPORTS_MANAGE)
        ).toBe(true);
      }
    );

    it.each(["SUPER_ADMIN", "NATIONAL_ADMIN"] as const)(
      "allows %s to manage championship events",
      (role) => {
        expect(
          hasPermission(role, PERMISSIONS.CHAMPIONSHIP_EVENTS_MANAGE)
        ).toBe(true);
      }
    );

    it("allows all roles to view sports", () => {
      for (const role of [
        "SUPER_ADMIN",
        "NATIONAL_ADMIN",
        "STATE_ADMIN",
      ] as const) {
        expect(
          hasPermission(role, PERMISSIONS.SPORTS_VIEW)
        ).toBe(true);
      }
    });

    it("prevents state administrators from managing sports and events", () => {
      expect(
        hasPermission("STATE_ADMIN", PERMISSIONS.SPORTS_MANAGE)
      ).toBe(false);

      expect(
        hasPermission(
          "STATE_ADMIN",
          PERMISSIONS.CHAMPIONSHIP_EVENTS_MANAGE
        )
      ).toBe(false);
    });
  });

  describe("Administrative management", () => {
    it("restricts global settings to super administrators", () => {
      expect(
        hasPermission("SUPER_ADMIN", PERMISSIONS.SETTINGS_UPDATE)
      ).toBe(true);

      expect(
        hasPermission("NATIONAL_ADMIN", PERMISSIONS.SETTINGS_UPDATE)
      ).toBe(false);

      expect(
        hasPermission("STATE_ADMIN", PERMISSIONS.SETTINGS_UPDATE)
      ).toBe(false);
    });

    it("allows only super administrators to manage national administrators", () => {
      expect(
        hasPermission(
          "SUPER_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_NATIONAL
        )
      ).toBe(true);

      expect(
        hasPermission(
          "NATIONAL_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_NATIONAL
        )
      ).toBe(false);

      expect(
        hasPermission(
          "STATE_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_NATIONAL
        )
      ).toBe(false);
    });

    it("prevents state administrators from managing administrators", () => {
      expect(
        hasPermission(
          "STATE_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
        )
      ).toBe(false);
    });

    it("allows national and super administrators to manage state administrators", () => {
      expect(
        hasPermission(
          "SUPER_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
        )
      ).toBe(true);

      expect(
        hasPermission(
          "NATIONAL_ADMIN",
          PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
        )
      ).toBe(true);
    });
  });
  describe("Bulk management permissions", () => {
  const roles = [
    "SUPER_ADMIN",
    "NATIONAL_ADMIN",
    "STATE_ADMIN",
  ] as const;

  const permissions = [
    PERMISSIONS.IMPORTS_VIEW,
    PERMISSIONS.IMPORTS_CREATE,
    PERMISSIONS.IMPORTS_CANCEL,
    PERMISSIONS.PHOTOS_VIEW,
    PERMISSIONS.PHOTOS_UPLOAD,
    PERMISSIONS.PHOTOS_CANCEL,
  ] as const;

  for (const role of roles) {
    it.each(permissions)(
      `${role} has permission %s`,
      (permission) => {
        expect(
          hasPermission(role, permission)
        ).toBe(true);
      }
    );
  }
});
});

describe("NPCMS jurisdiction authorization", () => {
  describe("State access", () => {
    it("allows state administrators to access their assigned state", () => {
      expect(canAccessStateCode(ondoAdmin, "ON")).toBe(true);
      expect(canAccessStateUuid(ondoAdmin, ONDO_UUID)).toBe(true);
    });

    it("denies state administrators access to another state", () => {
      expect(canAccessStateCode(ondoAdmin, "LA")).toBe(false);
      expect(canAccessStateUuid(ondoAdmin, LAGOS_UUID)).toBe(false);
    });

    it("allows national administrators to access all states", () => {
      expect(canAccessStateCode(nationalAdmin, "ON")).toBe(true);
      expect(canAccessStateCode(nationalAdmin, "LA")).toBe(true);
      expect(canAccessStateUuid(nationalAdmin, ONDO_UUID)).toBe(true);
      expect(canAccessStateUuid(nationalAdmin, LAGOS_UUID)).toBe(true);
    });

    it("allows super administrators to access all states", () => {
      expect(canAccessStateCode(superAdmin, "ON")).toBe(true);
      expect(canAccessStateCode(superAdmin, "LA")).toBe(true);
      expect(canAccessStateUuid(superAdmin, ONDO_UUID)).toBe(true);
      expect(canAccessStateUuid(superAdmin, LAGOS_UUID)).toBe(true);
    });
  });

describe("Participant verification jurisdiction", () => {
  it("allows state administrators to verify only their assigned state", () => {
    expect(
      canVerifyStateCode(ondoAdmin, "ON")
    ).toBe(true);

    expect(
      canVerifyStateCode(ondoAdmin, "LA")
    ).toBe(false);

    expect(
      canVerifyStateUuid(ondoAdmin, ONDO_UUID)
    ).toBe(true);

    expect(
      canVerifyStateUuid(ondoAdmin, LAGOS_UUID)
    ).toBe(false);

    expect(
      canReviewParticipantVerificationStateUuid(
        ondoAdmin,
        ONDO_UUID
      )
    ).toBe(true);

    expect(
      canReviewParticipantVerificationStateUuid(
        ondoAdmin,
        LAGOS_UUID
      )
    ).toBe(false);
  });

  it.each([
    nationalAdmin,
    superAdmin,
  ])(
    "allows $role to access states but denies verification",
    (admin) => {
      expect(
        canAccessStateCode(admin, "ON")
      ).toBe(true);

      expect(
        canAccessStateCode(admin, "LA")
      ).toBe(true);

      expect(
        canAccessStateUuid(admin, ONDO_UUID)
      ).toBe(true);

      expect(
        canAccessStateUuid(admin, LAGOS_UUID)
      ).toBe(true);

      expect(
        canVerifyStateCode(admin, "ON")
      ).toBe(false);

      expect(
        canVerifyStateCode(admin, "LA")
      ).toBe(false);

      expect(
        canVerifyStateUuid(admin, ONDO_UUID)
      ).toBe(false);

      expect(
        canVerifyStateUuid(admin, LAGOS_UUID)
      ).toBe(false);

      expect(
        canReviewParticipantVerificationStateUuid(
          admin,
          ONDO_UUID
        )
      ).toBe(false);

      expect(
        canReviewParticipantVerificationStateUuid(
          admin,
          LAGOS_UUID
        )
      ).toBe(false);
    }
  );
});

  describe("Inactive administrators", () => {
    it("denies inactive state administrators access and verification", () => {
      const inactiveAdmin: AdminProfile = {
        ...ondoAdmin,
        isActive: false,
      };

      expect(canAccessStateCode(inactiveAdmin, "ON")).toBe(false);
      expect(canVerifyStateCode(inactiveAdmin, "ON")).toBe(false);
      expect(canAccessStateUuid(inactiveAdmin, ONDO_UUID)).toBe(false);
      expect(canVerifyStateUuid(inactiveAdmin, ONDO_UUID)).toBe(false);
    });

    it("denies administrators without confirmed active status", () => {
      const unconfirmedAdmin = {
        ...ondoAdmin,
        isActive: undefined,
      } as AdminProfile;

      expect(canAccessStateCode(unconfirmedAdmin, "ON")).toBe(false);
      expect(canVerifyStateCode(unconfirmedAdmin, "ON")).toBe(false);
    });
  });
});
