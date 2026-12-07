export type AdminRole =
  | "SUPER_ADMIN"
  | "NATIONAL_ADMIN"
  | "STATE_ADMIN";

export interface AdminProfile {
  id: string;
  fullName: string;
  email: string;
  role: AdminRole;
  // Existing frontend state code, e.g. "ON"
  stateId: string | null;
  stateName: string | null;
  // Actual PostgreSQL state UUID
  stateUuid?: string | null;
  avatarUrl?: string;
  isActive?: boolean;
}

export const ADMIN_ROLE_LABELS: Record<
  AdminRole,
  string
> = {
  SUPER_ADMIN: "Super Administrator",
  NATIONAL_ADMIN:
    "National Administrator",
  STATE_ADMIN:
    "State Administrator",
};

export interface AuthActionResult {
  success: boolean;
  message: string;
}
