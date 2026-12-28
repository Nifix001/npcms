import type {
  IdCardStatus,
  IdCardSummary,
} from "./id-card.types";

export interface IdCardDashboardFilters {
  stateId?: string;
  editionId?: string;
  status?: IdCardStatus;
  search?: string;
  page: number;
  pageSize: number;
}

export interface IdCardDashboardRecord {
  cardId: string;
  cardNumber: string;

  participantId: string;
  registrationId: string;
  participantName: string;

  stateId: string;
  stateName: string;
  schoolName: string;

  editionId: string;
  editionName: string;

  version: number;
  status: IdCardStatus;

  issuedAt: string;
  expiresAt: string;

  invalidatedAt: string | null;
  invalidationReason: string | null;
}

export interface IdCardDashboardResult {
  summary: IdCardSummary;

  cards: IdCardDashboardRecord[];

  total: number;
  page: number;
  pageSize: number;
}

export interface IdCardDashboardOptions {
  states: {
    id: string;
    name: string;
  }[];

  editions: {
    id: string;
    name: string;
    year: number;
  }[];
}

export interface IdCardDashboardAccess {
  scopeKey: string;

  stateId: string | null;

  canGenerate: boolean;

  canAccessNationally: boolean;
}