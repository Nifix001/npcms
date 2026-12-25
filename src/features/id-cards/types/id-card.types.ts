import type {
  Database,
} from "@/types/database.types";

export type IdCardStatus =
  Database["public"]["Enums"]["id_card_status"];

export type IdCardEventType =
  Database["public"]["Enums"]["id_card_event_type"];

export type ParticipantIdCard =
  Database["public"]["Tables"]["participant_id_cards"]["Row"];

export type ParticipantIdCardEvent =
  Database["public"]["Tables"]["participant_id_card_events"]["Row"];

export interface IdCardListFilters {
  editionId?: string;

  stateId?: string;

  participantId?: string;

  status?: IdCardStatus;

  search?: string;

  page?: number;

  pageSize?: number;
}

export interface IdCardListItem {
  id: string;

  participant_id: string;

  state_id: string;

  edition_id: string;

  card_number: string;

  version: number;

  status: IdCardStatus;

  issued_by: string;

  issued_at: string;

  expires_at: string;

  invalidated_at: string | null;

  invalidation_reason: string | null;

  previous_card_id: string | null;
}

export interface IdCardListResult {
  data: IdCardListItem[];

  total: number;

  page: number;

  pageSize: number;

  totalPages: number;
}

export interface IdCardHistoryResult {
  card: IdCardListItem;

  events: ParticipantIdCardEvent[];
}

export interface IdCardAccessScope {
  adminId: string;

  role:
    | "SUPER_ADMIN"
    | "NATIONAL_ADMIN"
    | "STATE_ADMIN";

  stateId: string | null;

  canView: boolean;

  canGenerate: boolean;

  canAccessNationally: boolean;
}

export interface IdCardSummary {
  totalCards: number;

  activeCards: number;

  revokedCards: number;

  supersededCards: number;

  expiredCards: number;
}