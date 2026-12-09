import type { VerificationStatus } from "@/features/verification/types/verification.types";
import type { DocumentType } from "./document.types";

export type DocumentManagementFilter =
  | "all"
  | "uploaded"
  | "missing"
  | "exemption";

export interface DocumentManagementParticipant {
  id: string;
  registrationId: string;
  surname: string;
  firstName: string;
  otherNames: string;
  stateId: string;
  stateUuid: string;
  stateName: string;
  schoolName: string;
  verificationStatus: VerificationStatus;
  passportPhoto: string;
  signedFormDocumentId: string | null;
  exemptionEvidenceCount: number;
}

export interface DocumentManagementFilters {
  search: string;
  stateCode: string;
  documentFilter: DocumentManagementFilter;
  page: number;
  pageSize: number;
}

export interface DocumentManagementSummary {
  totalParticipants: number;
  signedFormParticipants: number;
  missingSignedFormParticipants: number;
  exemptionEvidenceParticipants: number;
}

export interface ParticipantDocumentHistoryItem {
  id: string;
  participantId: string;
  registrationId: string;
  type: DocumentType;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedByName: string;
  reference: string;
  isCurrent: boolean;
  replacedAt: string | null;
  storageDeletedAt: string | null;
}
