import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import type {
  AdminProfile,
} from "@/types/auth.types";

import type {
  ProcessedPhoto,
  PhotoUploadJob,
  PhotoUploadMode,
} from "../types/photo.types";

import {
  uploadParticipantDocument,
} from "@/features/documents/services/participant-document-upload";

import {
  getSupabaseDocumentId,
} from "@/features/documents/services/document-reference";

export async function saveParticipantPhoto(
  participantId: string,
  photo: ProcessedPhoto,
  admin: AdminProfile,
  allowReplacement = false,
  expectedReference?: string
): Promise<string> {
  if (!admin.isActive) {
    throw new Error("Active administrator access is required.");
  }

  const currentReference = expectedReference ?? "";

  if (currentReference && !allowReplacement) {
    throw new Error(
      "Confirm replacement of the existing photograph."
    );
  }

  const expectedCurrentDocumentId =
    currentReference
      ? getSupabaseDocumentId(currentReference)
      : undefined;

  if (currentReference && !expectedCurrentDocumentId) {
    throw new Error(
      "The existing photograph does not have a Supabase document reference. " +
      "Refresh the participant record before replacing it."
    );
  }

  const result = await uploadParticipantDocument({
    participantId,
    type: "PASSPORT_PHOTO",
    fileName: photo.originalFileName,
    contentType: photo.blob.type || "image/jpeg",
    blob: photo.blob,
    expectedCurrentDocumentId: expectedCurrentDocumentId ?? undefined,
  });

  return result.reference;
}

export function recordPhotoUploadJob(
  fileName: string,
  mode: PhotoUploadMode,
  totalFiles: number,
  successfulFiles: number,
  admin: AdminProfile
): PhotoUploadJob {
  const failedFiles = totalFiles - successfulFiles;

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
