import type {
  BULK_ID_CARD_FORMATS,
} from "../constants/bulk-id-card.constants";

export type BulkIdCardFormat =
  (typeof BULK_ID_CARD_FORMATS)[number];

export type BulkIdCardItemStatus =
  | "PENDING"
  | "PROCESSING"
  | "ISSUED"
  | "EXISTING"
  | "FAILED";

export interface BulkIdCardCandidate {
  participantId: string;

  registrationId: string;

  participantName: string;

  schoolId: string;

  schoolName: string;

  stateId: string;

  stateName: string;

  editionId: string;

  verificationStatus: string;
}

export interface BulkIdCardCandidateResult {
  data: BulkIdCardCandidate[];

  total: number;

  page: number;

  pageSize: number;

  totalPages: number;
}

export interface BulkIdCardCandidateFilters {
  stateId?: string;

  schoolId?: string;

  editionId?: string;

  search?: string;

  page?: number;

  pageSize?: number;
}

export interface BulkIdCardItem {
  participantId: string;

  participantName: string;

  registrationId: string;

  requestId: string;

  status: BulkIdCardItemStatus;

  cardId?: string;

  cardNumber?: string;

  error?: string;
}

export interface BulkIdCardPrintRequest {
  cardIds: string[];

  format: BulkIdCardFormat;
}

export interface BulkIdCardPdfResult {
  bytes: Uint8Array;

  fileName: string;

  cardCount: number;
}

export interface BulkIdCardOption {
  id: string;

  name: string;
}

export interface BulkIdCardOptions {
  states: BulkIdCardOption[];

  schools: Array<
    BulkIdCardOption & {
      stateId: string;
    }
  >;

  editions: BulkIdCardOption[];

  restrictedStateId: string | null;
}