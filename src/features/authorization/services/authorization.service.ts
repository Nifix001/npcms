
import "server-only";

import { redirect } from "next/navigation";

import {
  getCurrentAdmin,
  requireAdmin,
} from "@/features/auth/services/auth.service";

import type {
  AdminProfile,
} from "@/types/auth.types";

import {
  PERMISSIONS,
  type Permission,
} from "../constants/permissions";

import {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  canAccessStateUuid,
  canVerifyStateUuid,
  canReviewParticipantVerificationStateUuid,
} from "../utils/permissions";

export class AuthorizationError extends Error {
  constructor(
    message: string,
    public readonly status: 401 | 403 = 403
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Used primarily by protected pages.
 */
export async function requirePermission(
  permission: Permission
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (!hasPermission(admin.role, permission)) {
    redirect("/access-denied");
  }

  return admin;
}

export async function requireAllPermissions(
  permissions: readonly Permission[]
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (
    !hasAllPermissions(admin.role, permissions)
  ) {
    redirect("/access-denied");
  }

  return admin;
}

export async function requireAnyPermission(
  permissions: readonly Permission[]
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (
    !hasAnyPermission(admin.role, permissions)
  ) {
    redirect("/access-denied");
  }

  return admin;
}

/**
 * Used by server actions and route handlers.
 * Throws an error rather than redirecting.
 */
export async function authorizeAction(
  permission: Permission
): Promise<AdminProfile> {
  const admin = await getCurrentAdmin();

  if (!admin) {
    throw new AuthorizationError(
      "Authentication required.",
      401
    );
  }

  if (!hasPermission(admin.role, permission)) {
    throw new AuthorizationError(
      "You do not have permission to perform this action.",
      403
    );
  }

  return admin;
}

/**
 * Requires both a permission and access
 * to the target jurisdiction.
 */
export async function authorizeStateAction(
  permission: Permission,
  stateUuid: string
): Promise<AdminProfile> {
  const admin = await authorizeAction(permission);

  if (!canAccessStateUuid(admin, stateUuid)) {
    throw new AuthorizationError(
      "You cannot access records belonging to this state.",
      403
    );
  }

  return admin;
}

type VerificationDecision =
  | "VERIFIED"
  | "REJECTED"
  | "CORRECTION_REQUIRED";

export async function authorizeVerification(
  stateUuid: string,
  decision: VerificationDecision
): Promise<AdminProfile> {
  const permissionMap = {
    VERIFIED: PERMISSIONS.PARTICIPANTS_VERIFY,

    REJECTED: PERMISSIONS.PARTICIPANTS_REJECT,

    CORRECTION_REQUIRED:
      PERMISSIONS.PARTICIPANTS_REQUEST_CORRECTION,
  } as const;

  const permission = permissionMap[decision];

  if (!permission) {
    throw new AuthorizationError(
      "Invalid verification decision."
    );
  }

  const admin = await authorizeAction(permission);

  if (!canReviewParticipantVerificationStateUuid(admin, stateUuid)) {
    throw new AuthorizationError(
      "Only the assigned state administrator can review this participant."
    );
  }

  return admin;
}

export async function authorizeExemptionReview(
  stateUuid: string,
  decision: "APPROVED" | "REJECTED"
): Promise<AdminProfile> {
  if (
    decision !== "APPROVED" &&
    decision !== "REJECTED"
  ) {
    throw new AuthorizationError(
      "Invalid exemption decision."
    );
  }

  const permission =
    decision === "APPROVED"
      ? PERMISSIONS.BIOMETRICS_APPROVE_EXEMPTION
      : PERMISSIONS.BIOMETRICS_REJECT_EXEMPTION;

  const admin = await authorizeAction(permission);

  if (!canVerifyStateUuid(admin, stateUuid)) {
    throw new AuthorizationError(
      "You are not authorized to review this exemption."
    );
  }

  return admin;
}
