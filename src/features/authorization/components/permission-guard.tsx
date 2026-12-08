
"use client";

import type { ReactNode } from "react";

import type {
  Permission,
} from "../constants/permissions";

import {
  usePermissions,
} from "../hooks/use-permissions";

interface PermissionGuardProps {
  children: ReactNode;

  permission?: Permission;

  permissions?: readonly Permission[];

  mode?: "all" | "any";

  stateCode?: string;

  fallback?: ReactNode;
}

export function PermissionGuard({
  children,
  permission,
  permissions = [],
  mode = "all",
  stateCode,
  fallback = null,
}: PermissionGuardProps) {
  const {
    canAll,
    canAny,
    canAccessState,
  } = usePermissions();

  const requiredPermissions = [
    ...(permission ? [permission] : []),
    ...permissions,
  ];

  // Fail closed when no permission is supplied.
  if (requiredPermissions.length === 0) {
    return <>{fallback}</>;
  }

  const permitted =
    mode === "all"
      ? canAll(requiredPermissions)
      : canAny(requiredPermissions);

  const stateAllowed =
    stateCode === undefined ||
    canAccessState(stateCode);

  if (!permitted || !stateAllowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
