import type {
  ParticipantFormValues,
} from "../schemas/participant.schema";

export type VerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "CORRECTION_REQUIRED";

export type BiometricStatus =
  | "NOT_ENROLLED"
  | "PARTIAL"
  | "ENROLLED"
  | "EXEMPTED";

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

  createdAt: string;
  updatedAt: string;
  createdBy: string;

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
    | "BIOMETRIC_UPDATE";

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
  if (biometrics.leftThumb && biometrics.rightThumb) {
    return "ENROLLED";
  }

  if (
    biometrics.exemptionApproved &&
    biometrics.exemptionReason.trim() &&
    biometrics.exemptionEvidence
  ) {
    return "EXEMPTED";
  }

  if (biometrics.leftThumb || biometrics.rightThumb) {
    return "PARTIAL";
  }

  return "NOT_ENROLLED";
}
