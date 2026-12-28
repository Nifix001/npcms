import type {
  Database,
} from "@/types/database.types";

import type {
  AdminRole,
} from "@/types/auth.types";

import type {
  ADMINISTRATOR_ACCOUNT_STATUSES,
  ASSIGNABLE_ADMINISTRATOR_ROLES,
} from "../constants/administrator-management.constants";

export type AdministratorProfileRow =
  Database["public"]["Tables"]["profiles"]["Row"];

export type AdministratorMembershipRow =
  Database["public"]["Tables"]["admin_memberships"]["Row"];

export type AssignableAdministratorRole =
  (typeof ASSIGNABLE_ADMINISTRATOR_ROLES)[number];

export type AdministratorAccountStatus =
  (typeof ADMINISTRATOR_ACCOUNT_STATUSES)[number];

export interface AdministratorManagementAccess {
  actorId: string;

  role: AdminRole;

  stateId: string | null;

  canViewAdministrators: boolean;

  canViewNationally: boolean;

  canManageStateAdministrators: boolean;

  canManageNationalAdministrators: boolean;

  canManageSuperAdministrators: false;

  canManageOwnMembership: false;
}

export interface AdministratorManagementActor {
  id: string;

  role: AdminRole;

  stateId: string | null;

  isActive: boolean;
}

export interface AdministratorManagementTarget {
  id: string;

  role: AdminRole;

  stateId: string | null;

  isActive: boolean;
}

export interface AdministratorTargetAccess {
  targetUserId: string;

  canView: boolean;

  canManage: boolean;
}

export interface AdministratorRoleAssignment {
  role: AssignableAdministratorRole;

  stateId: string | null;
}

export interface AdministratorDirectoryRecord {
  userId: string;

  fullName: string;

  email: string;

  role: AdminRole;

  stateId: string | null;

  stateName: string | null;

  profileActive: boolean;

  membershipActive: boolean;

  status: AdministratorAccountStatus;

  createdAt: string;

  updatedAt: string;
}