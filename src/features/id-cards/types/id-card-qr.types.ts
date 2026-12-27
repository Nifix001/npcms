import type {
  IdCardStatus,
} from "./id-card.types";

export interface GeneratedIdCardCredential {
  token: string;

  tokenHash: string;

  encryptedToken: string;

  keyVersion: number;
}

export interface StoredIdCardCredential {
  cardId: string;

  tokenHash: string;

  encryptedToken: string;

  keyVersion: number;
}

export interface IdCardVerificationResult {
  valid: boolean;

  message: string;
}

export interface IdCardRevocationResult {
  cardId: string;

  status: IdCardStatus;

  invalidatedAt: string | null;
}