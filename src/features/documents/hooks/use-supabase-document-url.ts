"use client";

import { useEffect, useState } from "react";

import {
  getParticipantDocumentUrlAction,
} from "../actions/participant-document.actions";

import {
  getSupabaseDocumentId,
  type ParticipantStoredDocumentType,
} from "../services/document-reference";

interface DocumentMetadata {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

interface SupabaseDocumentUrlState {
  key: string;
  document: DocumentMetadata | null;
  url: string | null;
  loading: boolean;
  error: string | null;
}

export function useSupabaseDocumentUrl(
  reference: string,
  participantId: string,
  documentType: ParticipantStoredDocumentType
) {
  const documentId = getSupabaseDocumentId(reference);

  const key = `${documentId}:${participantId}:${documentType}`;

  const [state, setState] =
    useState<SupabaseDocumentUrlState>({
      key: "",
      document: null,
      url: null,
      loading: false,
      error: null,
    });

  useEffect(() => {
    if (!documentId) return;

    let active = true;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    async function loadDocumentUrl() {
      try {
        const result = await getParticipantDocumentUrlAction({
          documentId,
          participantId,
          documentType,
        });

        if (!active) return;

        setState({
          key,
          document: {
            fileName: result.fileName,
            contentType: result.contentType,
            sizeBytes: result.sizeBytes,
          },
          url: result.signedUrl,
          loading: false,
          error: null,
        });

        // Refresh 30 seconds before the signed URL expires.
        const refreshDelay = Math.max(
          30,
          result.expiresInSeconds - 30
        ) * 1000;

        refreshTimer = setTimeout(
          () => void loadDocumentUrl(),
          refreshDelay
        );
      } catch (error) {
        if (!active) return;

        setState({
          key,
          document: null,
          url: null,
          loading: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to retrieve participant document.",
        });
      }
    }

    void loadDocumentUrl();

    return () => {
      active = false;

      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }
    };
  }, [documentId, participantId, documentType, key]);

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
    loading: state.loading,
    error: state.error,
  };
}
