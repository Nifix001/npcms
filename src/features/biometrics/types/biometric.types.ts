
export type ThumbPosition = "LEFT" | "RIGHT";

export type BiometricStatus =
  | "NOT_ENROLLED"
  | "PARTIALLY_ENROLLED"
  | "ENROLLED"
  | "CAPTURE_FAILED"
  | "REVIEW_REQUIRED"
  | "EXEMPTION_PENDING"
  | "EXEMPTED";

export type ExemptionReason =
  | "PHYSICAL_LIMITATION"
  | "PERSISTENT_CAPTURE_FAILURE"
  | "OTHER";

export type ExemptionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface FingerprintCapture {
  id: string;
  position: ThumbPosition;
  quality: number;
  capturedAt: string;
  capturedBy: string;
  deviceId: string;
  simulated: true;
}

export interface BiometricEnrollment {
  participantId: string;
  stateId: string;

  leftThumb: FingerprintCapture | null;
  rightThumb: FingerprintCapture | null;

  updatedAt: string;
}

export interface BiometricExemption {
  id: string;
  participantId: string;
  stateId: string;

  reason: ExemptionReason;
  description: string;
  evidenceReference: string;

  status: ExemptionStatus;

  requestedBy: string;
  requestedAt: string;

  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewRemarks: string;
}

export const BIOMETRIC_STATUS_LABELS:
  Record<BiometricStatus, string> = {
    NOT_ENROLLED: "Not Enrolled",
    PARTIALLY_ENROLLED: "Partially Enrolled",
    ENROLLED: "Enrolled",
    CAPTURE_FAILED: "Capture Failed",
    REVIEW_REQUIRED: "Review Required",
    EXEMPTION_PENDING: "Exemption Pending",
    EXEMPTED: "Exempted",
  };

export function getBiometricStatus(
  enrollment?: BiometricEnrollment,
  exemption?: BiometricExemption
): BiometricStatus {
  if (exemption?.status === "APPROVED") {
    return "EXEMPTED";
  }

  if (exemption?.status === "PENDING") {
    return "EXEMPTION_PENDING";
  }

  if (enrollment?.leftThumb && enrollment?.rightThumb) {
    return "ENROLLED";
  }

  if (enrollment?.leftThumb || enrollment?.rightThumb) {
    return "PARTIALLY_ENROLLED";
  }

  return "NOT_ENROLLED";
}
