
import type { Database } from "@/types/database.types";

export type ChampionshipStatus =
  Database["public"]["Enums"]["championship_status"];

export interface BulkStateOption {
  id: string;
  code: string;
  label: string;
}

export interface BulkEditionOption {
  id: string;
  label: string;
  year: number;
  status: ChampionshipStatus;
  isCurrent: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
}

export interface BulkJobOptions {
  states: BulkStateOption[];
  editions: BulkEditionOption[];
  currentEdition: BulkEditionOption | null;
}
