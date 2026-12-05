
export type AdminRole =
  | "SUPER_ADMIN"
  | "NATIONAL_ADMIN"
  | "STATE_ADMIN";

export interface AdminProfile {
  id: string;
  fullName: string;
  email: string;
  role: AdminRole;
  stateId: string | null;
  stateName: string | null;
  avatarUrl?: string;
}

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Administrator",
  NATIONAL_ADMIN: "National Administrator",
  STATE_ADMIN: "State Administrator",
};
