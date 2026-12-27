import type {
  ID_CARD_ELIGIBILITY_CHECKS,
  ID_CARD_BIOMETRIC_BASES,
} from "../constants/id-card-issuance.constants";

export type IdCardEligibilityCheck =
  (typeof ID_CARD_ELIGIBILITY_CHECKS)[number];

export type IdCardBiometricBasis =
  (typeof ID_CARD_BIOMETRIC_BASES)[number];

export type IdCardEligibilityChecks = Record<
  IdCardEligibilityCheck,
  boolean
>;

export interface IdCardEligibility {
  participantId: string;

  stateId: string;

  editionId: string;

  eligible: boolean;

  checks: IdCardEligibilityChecks;

  biometricBasis: IdCardBiometricBasis;

  existingCardId: string | null;

  expiresAt: string;
}

export interface IdCardIssuanceRequest {
  participantId: string;

  requestId: string;
}

export interface IdCardIssuanceResult {
  cardId: string;

  cardNumber: string;

  participantId: string;

  version: number;

  status: "ACTIVE";

  issuedAt: string;

  expiresAt: string;

  reused: boolean;
}