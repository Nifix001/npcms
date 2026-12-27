import type {
  PUBLIC_VERIFICATION_STATUSES,
} from "../constants/public-verification.constants";

export type PublicVerificationStatus =
  (typeof PUBLIC_VERIFICATION_STATUSES)[number];

export interface PublicVerificationResponse {
  status: PublicVerificationStatus;

  valid: boolean;

  message: string;

  checkedAt?: string;

  retryAfter?: number;
}

export interface PublicVerificationRateLimitResult {
  allowed: boolean;

  retryAfter: number;
}

export type PublicVerificationViewState =
  | "INITIALIZING"
  | "CHECKING"
  | PublicVerificationStatus;