
import {
  openDB,
  type DBSchema,
} from "idb";

import type {
  StoredDocument,
  DocumentType,
} from "../types/document.types";

interface NPCMSDocumentDatabase
  extends DBSchema {
  documents: {
    key: string;
    value: StoredDocument;

    indexes: {
      "by-participant": string;
      "by-state": string;
    };
  };
}

function getDatabase() {
  if (typeof window === "undefined") {
    throw new Error(
      "Document storage is only available in the browser."
    );
  }

  return openDB<NPCMSDocumentDatabase>(
    "npcms-document-storage",
    1,
    {
      upgrade(db) {
        if (
          !db.objectStoreNames.contains(
            "documents"
          )
        ) {
          const store = db.createObjectStore(
            "documents",
            {
              keyPath: "id",
            }
          );

          store.createIndex(
            "by-participant",
            "participantId"
          );

          store.createIndex(
            "by-state",
            "stateId"
          );
        }
      },
    }
  );
}

export function createDocumentReference(
  documentId: string
): string {
  return `indexeddb-document:${documentId}`;
}

export function getDocumentId(
  reference: string
): string | null {
  const prefix = "indexeddb-document:";

  if (!reference.startsWith(prefix)) {
    return null;
  }

  return reference.slice(prefix.length) || null;
}

export async function saveDocument(
  document: StoredDocument
): Promise<void> {
  const db = await getDatabase();

  await db.put("documents", document);
}

export async function getDocument(
  documentId: string
): Promise<StoredDocument | undefined> {
  const db = await getDatabase();

  return db.get("documents", documentId);
}

export async function deleteDocument(
  documentId: string
): Promise<void> {
  const db = await getDatabase();

  await db.delete("documents", documentId);
}

export async function getParticipantDocuments(
  participantId: string
): Promise<StoredDocument[]> {
  const db = await getDatabase();

  return db.getAllFromIndex(
    "documents",
    "by-participant",
    participantId
  );
}

export async function getReferencedDocument(
  reference: string,
  participantId: string,
  type: DocumentType
): Promise<StoredDocument | null> {
  const documentId = getDocumentId(reference);

  if (!documentId) {
    return null;
  }

  const document = await getDocument(
    documentId
  );

  if (
    !document ||
    document.participantId !== participantId ||
    document.type !== type ||
    document.reference !== reference ||
    !document.blob.size
  ) {
    return null;
  }

  return document;
}

export async function clearDocumentStorage() {
  const db = await getDatabase();

  await db.clear("documents");
}
