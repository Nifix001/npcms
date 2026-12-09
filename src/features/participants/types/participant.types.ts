
import type {
  ParticipantFormValues,
} from "../schemas/participant.schema";

import type {
  BiometricStatus,
} from "@/features/biometrics/types/biometric.types";

import type {
  VerificationStatus,
} from "@/features/verification/types/verification.types";

export type {
  BiometricStatus,
  VerificationStatus,
};

export interface ParticipantBiometrics {
  leftThumb: boolean;
  rightThumb: boolean;
  exemptionReason: string;
  exemptionEvidence: string;
  exemptionApproved: boolean;
}

export interface Participant extends ParticipantFormValues {
  id: string;
  registrationId: string;
  edition: number;

  verificationStatus: VerificationStatus;
  verificationRemarks: string;

  biometrics: ParticipantBiometrics;
  biometricStatus: BiometricStatus;

  createdAt: string;
  updatedAt: string;
  createdBy: string;

  ninLast4?: string | null;

  verifiedAt: string | null;
  verifiedBy: string | null;

  deletedAt: string | null;
}

export interface ActivityLog {
  id: string;

  action:
    | "CREATE_PARTICIPANT"
    | "UPDATE_PARTICIPANT"
    | "DELETE_PARTICIPANT"
    | "VERIFY_PARTICIPANT"
    | "BIOMETRIC_UPDATE"
    | "PHOTO_UPLOAD"
    | "DOCUMENT_UPLOAD";

  description: string;
  participantId: string;
  stateId: string;
  performedBy: string;
  createdAt: string;
}

export function getParticipantName(
  participant: Participant
) {
  return [
    participant.surname,
    participant.firstName,
    participant.otherNames,
  ]
    .filter(Boolean)
    .join(" ");
}

export function getBiometricStatus(
  biometrics: ParticipantBiometrics
): BiometricStatus {
  if (
    biometrics.leftThumb &&
    biometrics.rightThumb
  ) {
    return "ENROLLED";
  }

  if (
    biometrics.exemptionApproved &&
    biometrics.exemptionReason.trim() &&
    biometrics.exemptionEvidence
  ) {
    return "EXEMPTED";
  }

  if (
    biometrics.leftThumb ||
    biometrics.rightThumb
  ) {
    return "PARTIALLY_ENROLLED";
  }

  return "NOT_ENROLLED";
}
