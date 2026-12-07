
"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getDocumentId,
  getReferencedDocument,
} from "../services/document-storage";

import type {
  DocumentType,
  StoredDocument,
} from "../types/document.types";

interface DocumentState {
  key: string;
  document: StoredDocument | null;
  url: string | null;
  error: string | null;
}

export function useParticipantDocument(
  reference: string,
  participantId: string,
  type: DocumentType
) {
  const key =
    `${participantId}:${type}:${reference}`;

  const [state, setState] =
    useState<DocumentState>({
      key: "",
      document: null,
      url: null,
      error: null,
    });

  useEffect(() => {
    if (!getDocumentId(reference)) {
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    async function loadDocument() {
      try {
        const document =
          await getReferencedDocument(
            reference,
            participantId,
            type
          );

        if (!active) return;

        if (!document) {
          throw new Error(
            "Document is unavailable."
          );
        }

        objectUrl = URL.createObjectURL(
          document.blob
        );

        setState({
          key,
          document,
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
  ]);

  if (!getDocumentId(reference)) {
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
