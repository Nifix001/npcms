import type { Database } from "@/types/database.types";

export type ParticipantRow =
  Database["public"]["Tables"]["participants"]["Row"];

export type ParticipantSportsRow =
  Database["public"]["Tables"]["participant_sports"]["Row"];

export type ParticipantVerificationStatus =
  Database["public"]["Enums"]["verification_status"];

export type ParticipantBiometricStatus =
  Database["public"]["Enums"]["biometric_status"];

export interface ParticipantFilters {
  editionId: string;
  stateId: string;
  schoolId: string;

  verificationStatus:
    | "all"
    | ParticipantVerificationStatus;

  biometricStatus:
    | "all"
    | ParticipantBiometricStatus;

  search: string;
  page: number;
  pageSize: number;
}