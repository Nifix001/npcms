import type {
  AdministratorManagementActor,
  AdministratorManagementTarget,
  AdministratorRoleAssignment,
  AdministratorAccountStatus,
} from "../types/administrator-management.types";

export function hasValidAdministratorScope(
  actor: AdministratorManagementActor
): boolean {
  if (!actor.isActive) {
    return false;
  }

  switch (actor.role) {
    case "SUPER_ADMIN":
    case "NATIONAL_ADMIN":
      return actor.stateId === null;

    case "STATE_ADMIN":
      return (
        typeof actor.stateId === "string" &&
        actor.stateId.trim().length > 0
      );

    default:
      return false;
  }
}

export function canViewAdministratorsNationally(
  actor: AdministratorManagementActor
): boolean {
  return (
    hasValidAdministratorScope(actor) &&

    (
      actor.role === "SUPER_ADMIN" ||
      actor.role === "NATIONAL_ADMIN"
    )
  );
}

export function canViewAdministrator(
  actor: AdministratorManagementActor,

  target: AdministratorManagementTarget
): boolean {
  if (!hasValidAdministratorScope(actor)) {
    return false;
  }

  if (
    canViewAdministratorsNationally(actor)
  ) {
    return true;
  }

  return (
    actor.role === "STATE_ADMIN" &&

    target.role === "STATE_ADMIN" &&

    actor.stateId !== null &&

    actor.stateId === target.stateId
  );
}

export function canManageAdministrator(
  actor: AdministratorManagementActor,

  target: AdministratorManagementTarget
): boolean {
  if (!hasValidAdministratorScope(actor)) {
    return false;
  }

  // Prevent self-management.

  if (actor.id === target.id) {
    return false;
  }

  // Super administrator memberships
  // are protected from dashboard changes.

  if (target.role === "SUPER_ADMIN") {
    return false;
  }

  if (actor.role === "SUPER_ADMIN") {
    return (
      target.role === "NATIONAL_ADMIN" ||
      target.role === "STATE_ADMIN"
    );
  }

  if (actor.role === "NATIONAL_ADMIN") {
    return target.role === "STATE_ADMIN";
  }

  return false;
}

export function canAssignAdministratorRole(
  actor: AdministratorManagementActor,

  assignment: AdministratorRoleAssignment
): boolean {
  if (!hasValidAdministratorScope(actor)) {
    return false;
  }

  if (assignment.role === "STATE_ADMIN") {
    return (
      (
        actor.role === "SUPER_ADMIN" ||
        actor.role === "NATIONAL_ADMIN"
      ) &&

      typeof assignment.stateId === "string" &&

      assignment.stateId.trim().length > 0
    );
  }

  if (assignment.role === "NATIONAL_ADMIN") {
    return (
      actor.role === "SUPER_ADMIN" &&

      assignment.stateId === null
    );
  }

  return false;
}

export function canChangeAdministratorAssignment(
  actor: AdministratorManagementActor,

  target: AdministratorManagementTarget,

  assignment: AdministratorRoleAssignment
): boolean {
  return (
    canManageAdministrator(
      actor,
      target
    ) &&

    canAssignAdministratorRole(
      actor,
      assignment
    )
  );
}

export function getAdministratorAccountStatus(
  profileActive: boolean,

  membershipActive: boolean
): AdministratorAccountStatus {
  return (
    profileActive &&
    membershipActive
  )
    ? "ACTIVE"
    : "INACTIVE";
}