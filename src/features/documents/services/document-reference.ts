import type { DocumentType } from "../types/document.types";

export type ParticipantStoredDocumentType =
  | "PASSPORT_PHOTO"
  | DocumentType;

const SUPABASE_DOCUMENT_PREFIX = "supabase-document:";

export function createSupabaseDocumentReference(
  documentId: string
): string {
  return `${SUPABASE_DOCUMENT_PREFIX}${documentId}`;
}

export function getSupabaseDocumentId(
  reference: string
): string | null {
  if (!reference.startsWith(SUPABASE_DOCUMENT_PREFIX)) {
    return null;
  }

  return reference.slice(SUPABASE_DOCUMENT_PREFIX.length) || null;
}
