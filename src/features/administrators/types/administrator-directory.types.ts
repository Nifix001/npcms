import type {
  AdminRole,
} from "@/types/auth.types";

import type {
  AdministratorManagementAccess,
} from "./administrator-management.types";

import type {
  ADMINISTRATOR_DIRECTORY_ROLES,
  ADMINISTRATOR_DIRECTORY_STATUSES,
  ADMINISTRATOR_DIRECTORY_PAGE_SIZES,
} from "../constants/administrator-directory.constants";

export type AdministratorDirectoryRoleFilter =
  (typeof ADMINISTRATOR_DIRECTORY_ROLES)[number];

export type AdministratorDirectoryStatusFilter =
  (typeof ADMINISTRATOR_DIRECTORY_STATUSES)[number];

export type AdministratorDirectoryPageSize =
  (typeof ADMINISTRATOR_DIRECTORY_PAGE_SIZES)[number];

export type AdministratorDirectoryStatus =
  Exclude<
    AdministratorDirectoryStatusFilter,
    "ALL"
  >;

export type AdministratorDirectoryInvitationStatus =
  | "PENDING"
  | "SENT"
  | "ACCEPTED"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED";

export interface AdministratorDirectoryFilters {
  search: string;

  role: AdministratorDirectoryRoleFilter;

  state: string;

  status: AdministratorDirectoryStatusFilter;

  page: number;

  pageSize: AdministratorDirectoryPageSize;
}

export interface AdministratorDirectoryItem {
  userId: string;

  fullName: string;

  email: string;

  role: AdminRole;

  stateId: string | null;

  stateName: string | null;

  profileActive: boolean;

  membershipActive: boolean;

  assignmentVersion: number;

  status: AdministratorDirectoryStatus;

  invitationStatus:
    AdministratorDirectoryInvitationStatus | null;

  invitationExpiresAt: string | null;

  hasUnresolvedInvitation: boolean;

  canManage: boolean;

  createdAt: string;

  updatedAt: string;
}

export interface AdministratorDirectorySummary {
  total: number;

  active: number;

  inactive: number;

  invited: number;

  superAdmins: number;

  nationalAdmins: number;

  stateAdmins: number;
}

export interface AdministratorDirectoryPagination {
  page: number;

  pageSize: AdministratorDirectoryPageSize;

  total: number;

  totalPages: number;
}

export interface AdministratorDirectoryState {
  id: string;

  name: string;

  isActive: boolean;
}

export interface AdministratorDirectoryResponse {
  administrators: AdministratorDirectoryItem[];

  summary: AdministratorDirectorySummary;

  pagination: AdministratorDirectoryPagination;

  states: AdministratorDirectoryState[];
}

export interface AdministratorDirectoryPageData
  extends AdministratorDirectoryResponse {
  access: AdministratorManagementAccess;

  filters: AdministratorDirectoryFilters;
}

export type AdministratorDirectorySearchParams =
  Record<
    string,
    string | string[] | undefined
  >;