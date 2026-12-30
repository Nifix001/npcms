import type {
  DashboardEditionStatus,
} from "./dashboard-analytics.types";

export interface DashboardEditionOption {
  id: string;
  name: string;
  year: number;
  status: DashboardEditionStatus;
  isCurrent: boolean;
}

export interface DashboardStateOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface DashboardFilterOptions {
  canSelectState: boolean;
  assignedStateId: string | null;
  currentEditionId: string | null;
  editions: DashboardEditionOption[];
  states: DashboardStateOption[];
}

export type DashboardAdministratorRole =
  | "SUPER_ADMIN"
  | "NATIONAL_ADMIN"
  | "STATE_ADMIN";