import type {
  Database,
} from "@/types/database.types";

import type {
  AssignableAdministratorRole,
} from "./administrator-management.types";

export type AdministratorInvitationStatus =
  Database["public"]["Enums"]["administrator_invitation_status"];

export type AdministratorInvitationRow =
  Database["public"]["Tables"]["administrator_invitations"]["Row"];

export interface AdministratorInvitationRequest {
  requestId: string;

  fullName: string;

  email: string;

  role: AssignableAdministratorRole;

  stateId: string | null;
}

export interface AdministratorInvitationReservation {
  invitationId: string;

  status: AdministratorInvitationStatus;

  reused: boolean;
}

export interface AdministratorInvitationResult {
  invitationId: string;

  userId: string;

  status: "SENT";
}

export interface AdministratorInvitationState {
  id: string;

  name: string;
}

export interface AdministratorInvitationOptions {
  roles: AssignableAdministratorRole[];

  states: AdministratorInvitationState[];
}