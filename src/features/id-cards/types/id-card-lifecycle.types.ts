import type {
  IdCardStatus,
  IdCardEventType,
} from "./id-card.types";

export interface IdCardReissuanceRequest {
  cardId: string;

  requestId: string;

  reason: string;
}

export interface IdCardReissuanceResult {
  cardId: string;

  cardNumber: string;

  participantId: string;

  previousCardId: string;

  version: number;

  status: "ACTIVE";

  issuedAt: string;

  expiresAt: string;

  reused: boolean;
}

export interface IdCardLifecycleEvent {
  eventId: string;

  eventType: IdCardEventType;

  performedBy: string | null;

  reason: string | null;

  createdAt: string;
}

export interface IdCardLifecycleCard {
  cardId: string;

  cardNumber: string;

  version: number;

  status: IdCardStatus;

  issuedAt: string;

  expiresAt: string;

  issuedBy: string;

  invalidatedAt: string | null;

  invalidatedBy: string | null;

  invalidationReason: string | null;

  previousCardId: string | null;

  replacementReason: string | null;

  events: IdCardLifecycleEvent[];
}

export interface ParticipantIdCardLifecycle {
  participantId: string;

  stateId: string;

  editionId: string;

  totalCards: number;

  cards: IdCardLifecycleCard[];
}