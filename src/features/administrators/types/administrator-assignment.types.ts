import type {
  Database,
} from "@/types/database.types";

import type {
  AssignableAdministratorRole,
} from "./administrator-management.types";

import type {
  AdministratorInvitationState,
} from "./administrator-invitation.types";

export type AdministratorAssignmentHistoryRow =
  Database["public"]["Tables"]["administrator_assignment_history"]["Row"];

export interface AdministratorAssignment {
  userId: string;
  fullName: string;
  role: AssignableAdministratorRole;
  stateId: string | null;
  stateName: string | null;
  assignmentVersion: number;
  profileActive: boolean;
  membershipActive: boolean;
  hasPendingInvitation: boolean;
}

export interface AdministratorAssignmentRequest {
  requestId: string;
  userId: string;
  role: AssignableAdministratorRole;
  stateId: string | null;
  expectedVersion: number;
  reason: string;
}

export interface AdministratorAssignmentResult {
  historyId: string;
  userId: string;
  role: AssignableAdministratorRole;
  stateId: string | null;
  assignmentVersion: number;
  reused: boolean;
}

export interface AdministratorAssignmentHistoryRecord {
  id: string;
  userId: string;

  previousRole: AssignableAdministratorRole;
  previousStateId: string | null;
  previousStateName: string | null;

  newRole: AssignableAdministratorRole;
  newStateId: string | null;
  newStateName: string | null;

  previousVersion: number;
  newVersion: number;

  reason: string;
  changedBy: string;
  changedByName: string;
  createdAt: string;
}

export interface AdministratorAssignmentOptions {
  roles: AssignableAdministratorRole[];
  states: AdministratorInvitationState[];
}

export interface AdministratorAssignmentPageData {
  assignment: AdministratorAssignment;
  options: AdministratorAssignmentOptions;
  history: AdministratorAssignmentHistoryRecord[];
}