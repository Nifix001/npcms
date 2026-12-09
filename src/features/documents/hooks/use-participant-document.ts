"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getDocumentId,
  getReferencedDocument,
} from "../services/document-storage";

import {
  getSupabaseDocumentId,
} from "../services/document-reference";

import {
  useSupabaseDocumentUrl,
} from "./use-supabase-document-url";

import type {
  DocumentType,
  DocumentRecord,
} from "../types/document.types";

type DocumentPreviewMetadata = Pick<
  DocumentRecord,
  "fileName" | "contentType" | "size"
>;

interface DocumentState {
  key: string;
  document: DocumentPreviewMetadata | null;
  url: string | null;
  error: string | null;
}

export function useParticipantDocument(
  reference: string,
  participantId: string,
  type: DocumentType
) {
  const documentId = getDocumentId(reference);
  const supabaseDocumentId =
    getSupabaseDocumentId(reference);

  const key = `${participantId}:${type}:${reference}`;

  const remote = useSupabaseDocumentUrl(
    reference,
    participantId,
    type
  );

  const [state, setState] =
    useState<DocumentState>({
      key: "",
      document: null,
      url: null,
      error: null,
    });

  useEffect(() => {
    if (supabaseDocumentId || !documentId) return;

    let active = true;
    let objectUrl: string | null = null;

    async function loadDocument() {
      try {
        const storedDocument =
          await getReferencedDocument(
            reference,
            participantId,
            type
          );

        if (!active) return;

        if (!storedDocument) {
          throw new Error("Document is unavailable.");
        }

        objectUrl = URL.createObjectURL(
          storedDocument.blob
        );

        setState({
          key,
          document: {
            fileName: storedDocument.fileName,
            contentType: storedDocument.contentType,
            size: storedDocument.size,
          },
          url: objectUrl,
          error: null,
        });
      } catch (error) {
        if (!active) return;

        setState({
          key,
          document: null,
          url: null,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load document.",
        });
      }
    }

    void loadDocument();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    key,
    reference,
    participantId,
    type,
    documentId,
    supabaseDocumentId,
  ]);

  if (supabaseDocumentId) {
    return {
      document: remote.document
        ? {
            fileName: remote.document.fileName,
            contentType: remote.document.contentType,
            size: remote.document.sizeBytes,
          }
        : null,
      url: remote.url,
      loading: remote.loading,
      error: remote.error,
    };
  }

  if (!documentId) {
    return {
      document: null,
      url: null,
      loading: false,
      error: null,
    };
  }

  if (state.key !== key) {
    return {
      document: null,
      url: null,
      loading: true,
      error: null,
    };
  }

  return {
    document: state.document,
    url: state.url,
    loading: false,
    error: state.error,
  };
}
