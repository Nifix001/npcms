import type {
  AdminRole,
} from "@/types/auth.types";

export interface AdministratorPersonalProfile {
  userId: string;
  fullName: string;
  email: string;

  role: AdminRole;

  stateId: string | null;
  stateName: string | null;

  isActive: boolean;
  emailConfirmed: boolean;

  createdAt: string;
  updatedAt: string;

  lastSignInAt: string | null;
}

export interface UpdateAdministratorProfileRequest {
  requestId: string;

  fullName: string;

  expectedFullName: string;
}

export interface UpdateAdministratorProfileResult {
  userId: string;

  fullName: string;

  changed: boolean;

  reused: boolean;
}

export interface AdministratorProfileHistoryRecord {
  id: string;

  previousFullName: string;

  newFullName: string;

  createdAt: string;
}

export interface AdministratorProfilePageData {
  profile: AdministratorPersonalProfile;

  history: AdministratorProfileHistoryRecord[];
}

export interface ChangeAdministratorPasswordRequest {
  currentPassword: string;

  newPassword: string;

  confirmPassword: string;
}

export interface ChangeAdministratorPasswordResult {
  changed: true;

  otherSessionsRevoked: boolean;
}