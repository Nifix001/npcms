export const CHAMPIONSHIP_STATUSES = [
  "DRAFT",
  "REGISTRATION_OPEN",
  "REGISTRATION_CLOSED",
  "COMPLETED",
  "ARCHIVED",
] as const;

export type ChampionshipStatus =
  (typeof CHAMPIONSHIP_STATUSES)[number];

export interface ChampionshipEdition {
  id: string;
  year: number;
  name: string;
  status: ChampionshipStatus;
  isCurrent: boolean;
  registrationEnabled: boolean;
  registrationAvailable: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChampionshipSettings {
  editions: ChampionshipEdition[];
  canManage: boolean;
  serverTime: string;
}

export interface CreateChampionshipEditionInput {
  year: number;
  name: string;
}

export interface UpdateChampionshipEditionInput {
  editionId: string;
  expectedVersion: number;
  name: string;
  status: ChampionshipStatus;
  registrationEnabled: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  makeCurrent: boolean;
}

export type RegistrationAvailability =
  | "AVAILABLE"
  | "NO_CURRENT_EDITION"
  | "INACTIVE_EDITION"
  | "STATUS_CLOSED"
  | "SUSPENDED"
  | "DATES_NOT_CONFIGURED"
  | "NOT_STARTED"
  | "DEADLINE_PASSED";