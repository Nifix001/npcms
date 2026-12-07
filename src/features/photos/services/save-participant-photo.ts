
import {
  useNPCMSStore,
  canAccessState,
} from "@/stores/npcms-store";

import type {
  AdminProfile,
} from "@/types/auth.types";

import type {
  ProcessedPhoto,
  StoredPhoto,
  PhotoUploadJob,
  PhotoUploadMode,
} from "../types/photo.types";

import {
  savePhoto,
  deletePhoto,
  createPhotoReference,
  getPhotoId,
} from "./photo-storage";

export async function saveParticipantPhoto(
  participantId: string,
  photo: ProcessedPhoto,
  admin: AdminProfile,
  allowReplacement = false,
  expectedReference?: string
): Promise<string> {
  const participant =
    useNPCMSStore.getState().participants.find(
      (item) =>
        item.id === participantId &&
        !item.deletedAt
    );

  if (
    !participant ||
    !canAccessState(admin, participant.stateId)
  ) {
    throw new Error("Participant unavailable.");
  }

  if (
    expectedReference !== undefined &&
    participant.passportPhoto !== expectedReference
  ) {
    throw new Error(
      "Photograph changed after preview. Select the file again."
    );
  }

  if (
    participant.passportPhoto &&
    !allowReplacement
  ) {
    throw new Error(
      "Confirm replacement of the existing photograph."
    );
  }

  const previousReference =
    participant.passportPhoto;

  const photoId = crypto.randomUUID();

  const storedPhoto: StoredPhoto = {
    id: photoId,

    participantId: participant.id,

    registrationId:
      participant.registrationId,

    stateId: participant.stateId,

    blob: photo.blob,

    originalFileName:
      photo.originalFileName,

    contentType: "image/jpeg",

    size: photo.blob.size,

    width: photo.width,
    height: photo.height,

    uploadedBy: admin.id,

    uploadedAt: new Date().toISOString(),
  };

  await savePhoto(storedPhoto);

  const reference =
    createPhotoReference(photoId);

  try {
    useNPCMSStore
      .getState()
      .updateParticipantPhoto(
        participantId,
        reference,
        previousReference,
        admin
      );
  } catch (error) {
    // Avoid deleting a photograph if the state
    // was updated before a persistence error occurred.
    const current =
      useNPCMSStore.getState().participants.find(
        (item) => item.id === participantId
      );

    if (current?.passportPhoto !== reference) {
      await deletePhoto(photoId).catch(
        console.error
      );
    }

    throw error;
  }

  const previousPhotoId =
    getPhotoId(previousReference);

  if (previousPhotoId) {
    // Retain old images if cleanup fails.
    await deletePhoto(previousPhotoId).catch(
      console.error
    );
  }

  return reference;
}

export function recordPhotoUploadJob(
  fileName: string,
  mode: PhotoUploadMode,
  totalFiles: number,
  successfulFiles: number,
  admin: AdminProfile
): PhotoUploadJob {
  const failedFiles =
    totalFiles - successfulFiles;

  const job: PhotoUploadJob = {
    id: crypto.randomUUID(),

    fileName,
    mode,

    totalFiles,
    successfulFiles,
    failedFiles,

    status:
      successfulFiles === 0
        ? "FAILED"
        : failedFiles > 0
          ? "PARTIALLY_COMPLETED"
          : "COMPLETED",

    stateId:
      admin.role === "STATE_ADMIN"
        ? admin.stateId
        : null,

    uploadedBy: admin.id,
    uploadedByName: admin.fullName,

    uploadedAt: new Date().toISOString(),
  };

  useNPCMSStore
    .getState()
    .addPhotoUploadJob(job, admin);

  return job;
}
