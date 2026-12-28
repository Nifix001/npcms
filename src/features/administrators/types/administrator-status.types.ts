import type {
  Database,
} from "@/types/database.types";

import type {
  AssignableAdministratorRole,
} from "./administrator-management.types";

export type AdministratorStatusHistoryRow =
  Database["public"]["Tables"]["administrator_status_history"]["Row"];

export interface AdministratorAccountStatusDetails {
  userId: string;
  fullName: string;

  role: AssignableAdministratorRole;

  stateId: string | null;
  stateName: string | null;

  profileActive: boolean;
  membershipActive: boolean;

  statusVersion: number;
  assignmentVersion: number;

  canActivate: boolean;
  hasUnresolvedInvitation: boolean;
}

export interface AdministratorStatusChangeRequest {
  requestId: string;
  userId: string;

  active: boolean;

  expectedStatusVersion: number;
  expectedAssignmentVersion: number;

  reason: string;
}

export interface AdministratorStatusChangeResult {
  historyId: string;
  userId: string;

  active: boolean;
  statusVersion: number;

  reused: boolean;
}

export interface AdministratorStatusHistoryRecord {
  id: string;
  userId: string;

  previousActive: boolean;
  newActive: boolean;

  previousVersion: number;
  newVersion: number;

  reason: string;

  changedBy: string;
  changedByName: string;

  createdAt: string;
}

export interface AdministratorStatusPageData {
  account: AdministratorAccountStatusDetails;

  history: AdministratorStatusHistoryRecord[];
}