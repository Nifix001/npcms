import JSZip from "jszip";

import type {
  PhotoManagementParticipant,
} from "../types/photo-management.types";

import {
  MAX_ZIP_SIZE,
  MAX_ZIP_IMAGES,
  MAX_PHOTO_SIZE,
  MAX_TOTAL_IMAGE_BYTES,
  type PhotoUploadItem,
} from "../types/photo.types";

import {
  processPassportPhoto,
} from "./image-processor";

function validateZipFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".zip")) {
    throw new Error("Only ZIP files are supported.");
  }

  if (!file.size || file.size > MAX_ZIP_SIZE) {
    throw new Error(
      "ZIP file must be between 1 byte and 25 MB."
    );
  }
}

function isSafeArchivePath(path: string): boolean {
  return !(
    path.startsWith("/") ||
    path.includes("\\") ||
    /^[a-z]:/i.test(path) ||
    path.split("/").includes("..")
  );
}

function getRegistrationIdFromFileName(
  fileName: string
): string | null {
  if (!/\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
    return null;
  }

  return fileName
    .replace(/\.(jpg|jpeg|png|webp)$/i, "")
    .trim()
    .toUpperCase();
}

/**
 * Extracts registration IDs without loading image contents.
 * Only safe image filenames are returned.
 */
export async function extractPhotoZipRegistrationIds(
  file: File
): Promise<string[]> {
  validateZipFile(file);

  const zip = await JSZip.loadAsync(file);

  const entries = Object.values(zip.files).filter(
    (entry) =>
      !entry.dir &&
      !entry.name.startsWith("__MACOSX/") &&
      !entry.name.split("/").pop()?.startsWith(".")
  );

  if (!entries.length) {
    throw new Error("The ZIP file is empty.");
  }

  if (entries.length > MAX_ZIP_IMAGES) {
    throw new Error(
      `A maximum of ${MAX_ZIP_IMAGES} files is allowed.`
    );
  }

  const registrationIds = new Set<string>();

  for (const entry of entries) {
    const originalPath =
      entry.unsafeOriginalName ?? entry.name;

    if (!isSafeArchivePath(originalPath)) {
      continue;
    }

    const fileName =
      entry.name.split("/").pop() ?? entry.name;

    const registrationId =
      getRegistrationIdFromFileName(fileName);

    if (registrationId) {
      registrationIds.add(registrationId);
    }
  }

  if (!registrationIds.size) {
    throw new Error(
      "The ZIP archive contains no valid participant image filenames."
    );
  }

  return [...registrationIds];
}

/**
 * Matches ZIP entries against only the participants returned
 * by the authenticated, jurisdiction-scoped database lookup.
 */
export async function parsePhotoZip(
  file: File,
  participants: Pick<
    PhotoManagementParticipant,
    | "id"
    | "registrationId"
    | "surname"
    | "firstName"
    | "otherNames"
    | "stateId"
    | "schoolName"
    | "passportPhoto"
  >[]
): Promise<PhotoUploadItem[]> {
  validateZipFile(file);

  const zip = await JSZip.loadAsync(file);

  const entries = Object.values(zip.files).filter(
    (entry) =>
      !entry.dir &&
      !entry.name.startsWith("__MACOSX/") &&
      !entry.name.split("/").pop()?.startsWith(".")
  );

  if (!entries.length) {
    throw new Error("The ZIP file is empty.");
  }

  if (entries.length > MAX_ZIP_IMAGES) {
    throw new Error(
      `A maximum of ${MAX_ZIP_IMAGES} files is allowed.`
    );
  }

  const registrationMap = new Map(
    participants.map((participant) => [
      participant.registrationId.toUpperCase(),
      participant,
    ])
  );

  const results: PhotoUploadItem[] = [];
  const seenParticipants = new Set<string>();

  let totalImageBytes = 0;

  for (const entry of entries) {
    const fileName =
      entry.name.split("/").pop() ?? entry.name;

    const item: PhotoUploadItem = {
      id: crypto.randomUUID(),
      fileName,

      participantId: null,
      registrationId: null,
      participantName: "",

      status: "INVALID",
      message: "",
      photo: null,
    };

    const originalPath =
      entry.unsafeOriginalName ?? entry.name;

    if (!isSafeArchivePath(originalPath)) {
      item.message = "Unsafe archive filename.";
      results.push(item);
      continue;
    }

    const registrationId =
      getRegistrationIdFromFileName(fileName);

    if (!registrationId) {
      item.message = "Unsupported image format.";
      results.push(item);
      continue;
    }

    item.registrationId = registrationId;

    const participant =
      registrationMap.get(registrationId);

    if (!participant) {
      item.status = "UNMATCHED";
      item.message =
        "No accessible participant matches this filename.";
      results.push(item);
      continue;
    }

    item.participantId = participant.id;
    item.participantName = [
      participant.surname,
      participant.firstName,
      participant.otherNames,
    ].filter(Boolean).join(" ");

    item.expectedReference =
      participant.passportPhoto;

    if (seenParticipants.has(participant.id)) {
      item.status = "DUPLICATE";
      item.message =
        "Multiple images match the same participant.";

      for (const previous of results) {
        if (previous.participantId === participant.id) {
          previous.status = "DUPLICATE";
          previous.message =
            "Multiple images match this participant.";
          previous.photo = null;
        }
      }

      results.push(item);
      continue;
    }

    seenParticipants.add(participant.id);

    try {
      const blob = await entry.async("blob");

      totalImageBytes += blob.size;

      if (totalImageBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error(
          "Extracted image size exceeds the batch limit."
        );
      }

      if (blob.size > MAX_PHOTO_SIZE) {
        throw new Error(
          "Individual image exceeds 5 MB."
        );
      }

      const imageFile = new File(
        [blob],
        fileName
      );

      item.photo = await processPassportPhoto(imageFile);

      if (participant.passportPhoto) {
        item.status = "REPLACEMENT_REQUIRED";
        item.message =
          "Participant already has a photograph.";
      } else {
        item.status = "MATCHED";
        item.message = "Ready for upload.";
      }
    } catch (error) {
      item.status = "INVALID";
      item.message =
        error instanceof Error
          ? error.message
          : "Unable to process image.";
    }

    results.push(item);
  }

  return results;
}
