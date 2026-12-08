
import {
  strict as assert,
} from "node:assert";
import {
  describe,
  it,
} from "node:test";

const expect = (actual: unknown) => ({
  toBe(expected: unknown) {
    assert.equal(actual, expected);
  },
});

import type {
  AdminProfile,
} from "@/types/auth.types";

import {
  PERMISSIONS,
} from "../constants/permissions";

import {
  hasPermission,
  canAccessStateCode,
  canVerifyStateCode,
  canAccessStateUuid,
  canVerifyStateUuid,
} from "./permissions";

const ONDO_UUID =
  "00000000-0000-4000-8000-000000000001";

const LAGOS_UUID =
  "00000000-0000-4000-8000-000000000002";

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
  it("allows state administrators to verify participants", () => {
    expect(
      hasPermission(
        "STATE_ADMIN",
        PERMISSIONS.PARTICIPANTS_VERIFY
      )
    ).toBe(true);
  });

  it("prevents national administrators from verifying participants", () => {
    expect(
      hasPermission(
        "NATIONAL_ADMIN",
        PERMISSIONS.PARTICIPANTS_VERIFY
      )
    ).toBe(false);
  });

  it("prevents super administrators from verifying participants", () => {
    expect(
      hasPermission(
        "SUPER_ADMIN",
        PERMISSIONS.PARTICIPANTS_VERIFY
      )
    ).toBe(false);
  });

  it("restricts global settings to super administrators", () => {
    expect(
      hasPermission(
        "SUPER_ADMIN",
        PERMISSIONS.SETTINGS_UPDATE
      )
    ).toBe(true);

    expect(
      hasPermission(
        "NATIONAL_ADMIN",
        PERMISSIONS.SETTINGS_UPDATE
      )
    ).toBe(false);

    expect(
      hasPermission(
        "STATE_ADMIN",
        PERMISSIONS.SETTINGS_UPDATE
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

  it("prevents national administrators from approving exemptions", () => {
    expect(
      hasPermission(
        "NATIONAL_ADMIN",
        PERMISSIONS.BIOMETRICS_APPROVE_EXEMPTION
      )
    ).toBe(false);
  });
});

describe("NPCMS jurisdiction authorization", () => {
  it("allows access to the assigned state", () => {
    expect(
      canAccessStateCode(ondoAdmin, "ON")
    ).toBe(true);
  });

  it("denies access to another state", () => {
    expect(
      canAccessStateCode(ondoAdmin, "LA")
    ).toBe(false);
  });

  it("allows national administrators to access all state codes", () => {
    expect(
      canAccessStateCode(nationalAdmin, "ON")
    ).toBe(true);

    expect(
      canAccessStateCode(nationalAdmin, "LA")
    ).toBe(true);
  });

  it("allows verification only in the assigned state", () => {
    expect(
      canVerifyStateCode(ondoAdmin, "ON")
    ).toBe(true);

    expect(
      canVerifyStateCode(ondoAdmin, "LA")
    ).toBe(false);
  });

  it("denies national and super administrator verification", () => {
    expect(
      canVerifyStateCode(nationalAdmin, "ON")
    ).toBe(false);

    expect(
      canVerifyStateCode(superAdmin, "ON")
    ).toBe(false);
  });

  it("enforces UUID-based jurisdiction access", () => {
    expect(
      canAccessStateUuid(ondoAdmin, ONDO_UUID)
    ).toBe(true);

    expect(
      canAccessStateUuid(ondoAdmin, LAGOS_UUID)
    ).toBe(false);
  });

  it("enforces UUID-based verification restrictions", () => {
    expect(
      canVerifyStateUuid(ondoAdmin, ONDO_UUID)
    ).toBe(true);

    expect(
      canVerifyStateUuid(ondoAdmin, LAGOS_UUID)
    ).toBe(false);

    expect(
      canVerifyStateUuid(superAdmin, ONDO_UUID)
    ).toBe(false);
  });

  it("denies inactive administrator access", () => {
    const inactiveAdmin = {
      ...ondoAdmin,
      isActive: false,
    };

    expect(
      canAccessStateCode(inactiveAdmin, "ON")
    ).toBe(false);

    expect(
      canVerifyStateCode(inactiveAdmin, "ON")
    ).toBe(false);
  });

  it("denies administrators without a confirmed active status", () => {
    const unconfirmedAdmin = {
      ...ondoAdmin,
      isActive: undefined,
    };

    expect(
      canAccessStateCode(unconfirmedAdmin, "ON")
    ).toBe(false);
  });
});
