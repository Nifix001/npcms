
import type {
  AdminProfile,
  AdminRole,
} from "@/types/auth.types";

import {
  ROLE_PERMISSIONS,
  type Permission,
} from "../constants/permissions";

export function hasPermission(
  role: AdminRole,
  permission: Permission
): boolean {
  return (
    ROLE_PERMISSIONS[role]?.includes(permission) ??
    false
  );
}

export function hasAllPermissions(
  role: AdminRole,
  permissions: readonly Permission[]
): boolean {
  return permissions.every((permission) =>
    hasPermission(role, permission)
  );
}

export function hasAnyPermission(
  role: AdminRole,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) =>
    hasPermission(role, permission)
  );
}

export function isActiveAdmin(
  admin: AdminProfile
): boolean {
  return admin.isActive === true;
}

export function canAccessStateCode(
  admin: AdminProfile,
  stateCode: string
): boolean {
  if (!isActiveAdmin(admin) || !stateCode) {
    return false;
  }

  if (
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN"
  ) {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateId === stateCode
  );
}

export function canAccessStateUuid(
  admin: AdminProfile,
  stateUuid: string
): boolean {
  if (!isActiveAdmin(admin) || !stateUuid) {
    return false;
  }

  if (
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN"
  ) {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateUuid === stateUuid
  );
}

export function canVerifyStateCode(
  admin: AdminProfile,
  stateCode: string
): boolean {
  if (!isActiveAdmin(admin) || !stateCode.trim()) {
    return false;
  }

  if (admin.role === "SUPER_ADMIN") {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateId === stateCode
  );
}

export function canVerifyStateUuid(
  admin: AdminProfile,
  stateUuid: string
): boolean {
  if (!isActiveAdmin(admin) || !stateUuid.trim()) {
    return false;
  }

  if (
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN"
  ) {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateUuid === stateUuid
  );
}


export function canReviewParticipantVerificationStateUuid(
  admin: AdminProfile,
  stateUuid: string
): boolean {
  if (!isActiveAdmin(admin) || !stateUuid.trim()) {
    return false;
  }

  if (admin.role === "SUPER_ADMIN") {
    return true;
  }

  return (
    admin.role === "STATE_ADMIN" &&
    admin.stateUuid === stateUuid
  );
}
