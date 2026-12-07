
import { openDB, type DBSchema } from "idb";

import type {
  StoredPhoto,
} from "../types/photo.types";

interface NPCMSPhotoDatabase extends DBSchema {
  photos: {
    key: string;
    value: StoredPhoto;

    indexes: {
      "by-participant": string;
      "by-state": string;
    };
  };
}

function getDatabase() {
  if (typeof window === "undefined") {
    throw new Error(
      "Photo storage is only available in the browser."
    );
  }

  return openDB<NPCMSPhotoDatabase>(
    "npcms-photo-storage",
    1,
    {
      upgrade(db) {
        if (!db.objectStoreNames.contains("photos")) {
          const store = db.createObjectStore(
            "photos",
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

export async function savePhoto(
  photo: StoredPhoto
): Promise<void> {
  const db = await getDatabase();

  await db.put("photos", photo);
}

export async function getPhoto(
  photoId: string
): Promise<StoredPhoto | undefined> {
  const db = await getDatabase();

  return db.get("photos", photoId);
}

export async function deletePhoto(
  photoId: string
): Promise<void> {
  const db = await getDatabase();

  await db.delete("photos", photoId);
}

export async function getParticipantPhotos(
  participantId: string
): Promise<StoredPhoto[]> {
  const db = await getDatabase();

  return db.getAllFromIndex(
    "photos",
    "by-participant",
    participantId
  );
}

export async function clearPhotoStorage() {
  const db = await getDatabase();

  await db.clear("photos");
}

export function createPhotoReference(
  photoId: string
): string {
  return `indexeddb:${photoId}`;
}

export function getPhotoId(
  reference: string
): string | null {
  if (!reference.startsWith("indexeddb:")) {
    return null;
  }

  return reference.slice("indexeddb:".length) || null;
}
