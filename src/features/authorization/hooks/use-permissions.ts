
"use client";

import { useAdmin } from "@/providers/admin-provider";

import {
  ROLE_PERMISSIONS,
  type Permission,
} from "../constants/permissions";

import {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  canAccessStateCode,
  canAccessStateUuid,
  canVerifyStateCode,
  canVerifyStateUuid,
  canReviewParticipantVerificationStateUuid,
} from "../utils/permissions";

export function usePermissions() {
  const { admin } = useAdmin();

  const active = admin.isActive === true;

  function can(permission: Permission) {
    return (
      active &&
      hasPermission(admin.role, permission)
    );
  }

  function canAll(
    permissions: readonly Permission[]
  ) {
    return (
      active &&
      hasAllPermissions(admin.role, permissions)
    );
  }

  function canAny(
    permissions: readonly Permission[]
  ) {
    return (
      active &&
      hasAnyPermission(admin.role, permissions)
    );
  }

  return {
    admin,

    permissions: active
      ? ROLE_PERMISSIONS[admin.role]
      : [],

    can,
    canAll,
    canAny,

    canAccessState: (stateCode: string) =>
      canAccessStateCode(admin, stateCode),

    canAccessStateUuid: (stateUuid: string) =>
      canAccessStateUuid(admin, stateUuid),

    canVerifyState: (stateCode: string) =>
      canVerifyStateCode(admin, stateCode),

    canVerifyStateUuid: (stateUuid: string) =>
      canVerifyStateUuid(admin, stateUuid),

    canReviewParticipantVerificationStateUuid: (
      stateUuid: string
    ) =>
      canReviewParticipantVerificationStateUuid(
        admin,
        stateUuid
      ),
  };
}
