import "server-only";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
  authorizeStateAction,
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

import type {
  IdCardAccessScope,
} from "../types/id-card.types";

type IdCardOperation =
  | "VIEW"
  | "GENERATE";

function getOperationPermission(
  operation: IdCardOperation
) {
  return operation === "VIEW"
    ? PERMISSIONS.ID_CARDS_VIEW
    : PERMISSIONS.ID_CARDS_GENERATE;
}

export async function authorizeIdCardAccess(
  operation: IdCardOperation = "VIEW"
): Promise<IdCardAccessScope> {
  const permission =
    getOperationPermission(operation);

  const admin =
    await authorizeAction(permission);

  const isNational =
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN";

  if (
    !isNational &&
    admin.role !== "STATE_ADMIN"
  ) {
    throw new AuthorizationError(
      "You do not have ID card access.",
      403
    );
  }

  if (
    admin.role === "STATE_ADMIN" &&
    !admin.stateUuid
  ) {
    throw new AuthorizationError(
      "No state is assigned to this administrator.",
      403
    );
  }

  return {
    adminId: admin.id,

    role: admin.role,

    stateId:
      isNational
        ? null
        : admin.stateUuid ?? null,

    canView:
      hasPermission(
        admin.role,
        PERMISSIONS.ID_CARDS_VIEW
      ),

    canGenerate:
      hasPermission(
        admin.role,
        PERMISSIONS.ID_CARDS_GENERATE
      ),

    canAccessNationally:
      isNational,
  };
}

export async function authorizeIdCardStateAccess(
  stateId: string,

  operation: IdCardOperation = "VIEW"
): Promise<IdCardAccessScope> {
  const permission =
    getOperationPermission(operation);

  await authorizeStateAction(
    permission,
    stateId
  );

  return authorizeIdCardAccess(operation);
}

export async function resolveIdCardStateScope(
  requestedStateId?: string,

  operation: IdCardOperation = "VIEW"
): Promise<{
  access: IdCardAccessScope;

  stateId: string | null;
}> {
  const access =
    await authorizeIdCardAccess(operation);

  if (requestedStateId) {
    await authorizeStateAction(
      getOperationPermission(operation),
      requestedStateId
    );

    return {
      access,
      stateId: requestedStateId,
    };
  }

  if (!access.canAccessNationally) {
    if (!access.stateId) {
      throw new AuthorizationError(
        "An assigned state is required.",
        403
      );
    }

    return {
      access,
      stateId: access.stateId,
    };
  }

  return {
    access,
    stateId: null,
  };
}