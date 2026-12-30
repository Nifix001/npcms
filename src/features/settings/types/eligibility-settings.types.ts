export interface EditionEligibilitySettings {
  editionId: string;
  name: string;
  year: number;

  status:
    | "DRAFT"
    | "REGISTRATION_OPEN"
    | "REGISTRATION_CLOSED"
    | "COMPLETED"
    | "ARCHIVED";

  isCurrent: boolean;

  minimumAge: number | null;
  maximumAge: number | null;
  referenceDate: string | null;

  version: number;
}

export interface EligibilitySettingsRecord {
  canManage: boolean;
  editions: EditionEligibilitySettings[];
}

export interface UpdateEligibilitySettingsInput {
  requestId: string;
  editionId: string;
  expectedVersion: number;

  minimumAge: number | null;
  maximumAge: number | null;
  referenceDate: string | null;
}

export interface EligibilityFormValues {
  enabled: boolean;
  minimumAge: string;
  maximumAge: string;
  referenceDate: string;
}

export interface VerificationReadinessChecks {
  registrationActive: boolean;
  ageEligible: boolean;
  schoolEligible: boolean;
  passportPhoto: boolean;
  signedRegistrationForm: boolean;
  biometrics: boolean;
  sportsRegistration: boolean;
}

export interface ParticipantVerificationReadiness {
  participantId: string;
  editionId: string;
  eligibilityVersion: number;
  ready: boolean;
  checks: VerificationReadinessChecks;

  biometricBasis:
    | "HARDWARE"
    | "APPROVED_EXEMPTION"
    | "INCOMPLETE";
}