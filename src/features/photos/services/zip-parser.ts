
import JSZip from "jszip";

import {
  getParticipantName,
  type Participant,
} from "@/features/participants/types/participant.types";

import type {
  AdminProfile,
} from "@/types/auth.types";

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

export async function parsePhotoZip(
  file: File,
  participants: Participant[],
  admin: AdminProfile
): Promise<PhotoUploadItem[]> {
  if (!file.name.toLowerCase().endsWith(".zip")) {
    throw new Error("Only ZIP files are supported.");
  }

  if (!file.size || file.size > MAX_ZIP_SIZE) {
    throw new Error(
      "ZIP file must be between 1 byte and 25 MB."
    );
  }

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

  const activeParticipants = participants.filter(
    (participant) => !participant.deletedAt
  );

  const registrationMap = new Map(
    activeParticipants.map((participant) => [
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

    if (
      originalPath.startsWith("/") ||
      originalPath.includes("\\") ||
      /^[a-z]:/i.test(originalPath) ||
      originalPath.split("/").includes("..")
    ) {
      item.message = "Unsafe archive filename.";

      results.push(item);

      continue;
    }

    if (!/\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
      item.message = "Unsupported image format.";

      results.push(item);

      continue;
    }

    const registrationId = fileName
      .replace(/\.(jpg|jpeg|png|webp)$/i, "")
      .trim()
      .toUpperCase();

    item.registrationId = registrationId;

    const participant =
      registrationMap.get(registrationId);

    if (!participant) {
      item.status = "UNMATCHED";

      item.message =
        "No active participant matches this filename.";

      results.push(item);

      continue;
    }

    if (
      admin.role === "STATE_ADMIN" &&
      participant.stateId !== admin.stateId
    ) {
      item.status = "UNAUTHORIZED";

      item.message =
        "Participant is outside your assigned state.";

      results.push(item);

      continue;
    }

    item.participantId = participant.id;

    item.participantName =
      getParticipantName(participant);

    item.expectedReference =
      participant.passportPhoto;

    if (seenParticipants.has(participant.id)) {
      item.status = "DUPLICATE";

      item.message =
        "Multiple images match the same participant.";

      // Reject the earlier matching image too.
      for (const previous of results) {
        if (
          previous.participantId === participant.id
        ) {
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

      item.photo =
        await processPassportPhoto(imageFile);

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

    if (totalImageBytes > MAX_TOTAL_IMAGE_BYTES) {
      throw new Error(
        "The archive exceeds the total extracted image limit."
      );
    }
  }

  return results;
}
