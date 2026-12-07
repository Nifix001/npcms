
export type DocumentType =
  | "SIGNED_REGISTRATION_FORM"
  | "BIOMETRIC_EXEMPTION_EVIDENCE";

export interface DocumentRecord {
  id: string;

  participantId: string;
  registrationId: string;
  stateId: string;

  type: DocumentType;

  fileName: string;
  contentType: string;
  size: number;

  reference: string;

  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;

  previousReference: string | null;
}

export interface StoredDocument
  extends DocumentRecord {
  blob: Blob;
}

export interface ValidatedDocument {
  fileName: string;
  contentType: string;
  size: number;
  blob: Blob;
}

export const MAX_DOCUMENT_SIZE =
  10 * 1024 * 1024;

export const DOCUMENT_TYPE_LABELS: Record<
  DocumentType,
  string
> = {
  SIGNED_REGISTRATION_FORM:
    "Signed Registration Form",

  BIOMETRIC_EXEMPTION_EVIDENCE:
    "Biometric Exemption Evidence",
};

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];
