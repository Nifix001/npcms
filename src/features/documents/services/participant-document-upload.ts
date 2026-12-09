import { createClient } from "@/lib/supabase/client";

import {
  reserveParticipantDocumentUploadAction,
  finalizeParticipantDocumentUploadAction,
  cleanupParticipantDocumentAction,
  getParticipantDocumentUploadStatusAction,
} from "@/features/documents/actions/participant-document.actions";

import type { DocumentType } from "../types/document.types";

import {
  createSupabaseDocumentReference,
} from "./document-reference";

export type ParticipantDocumentUploadType =
  | "PASSPORT_PHOTO"
  | DocumentType;

interface UploadParticipantDocumentInput {
  participantId: string;
  type: ParticipantDocumentUploadType;
  fileName: string;
  contentType: string;
  blob: Blob;
  expectedCurrentDocumentId?: string;
}

interface UploadParticipantDocumentResult {
  documentId: string;
  reference: string;
}

const FILE_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "An unexpected upload error occurred.";
}

function normalizeFileName(
  fileName: string,
  contentType: string
): string {
  const extension = FILE_EXTENSIONS[contentType];

  if (!extension) {
    throw new Error("Unsupported file content type.");
  }

  const safeName = fileName
    .replace(/[\/\\\u0000-\u001f\u007f]/g, "_")
    .trim();

  const baseName = safeName
    .replace(/\.[^.]*$/, "")
    .trim()
    .slice(0, 240);

  return `${baseName || "participant-document"}.${extension}`;
}

function validateUpload(
  input: UploadParticipantDocumentInput
): void {
  const allowedTypes =
    input.type === "PASSPORT_PHOTO"
      ? ["image/jpeg", "image/png", "image/webp"]
      : ["application/pdf", "image/jpeg", "image/png"];

  if (!allowedTypes.includes(input.contentType)) {
    throw new Error(
      "This file type is not allowed for the selected document."
    );
  }

  const maxSize =
    input.type === "PASSPORT_PHOTO"
      ? MAX_PHOTO_SIZE
      : MAX_DOCUMENT_SIZE;

  if (input.blob.size < 1 || input.blob.size > maxSize) {
    throw new Error(
      "The file is empty or exceeds the permitted size."
    );
  }
}

async function cleanupFailedUpload(
  documentId: string
): Promise<void> {
  await cleanupParticipantDocumentAction({
    documentId,
  });
}

async function finalizeWithRecovery(
  documentId: string,
  expectedCurrentDocumentId?: string
): Promise<void> {
  let initialError: unknown;

  try {
    await finalizeParticipantDocumentUploadAction({
      documentId,
      ...(expectedCurrentDocumentId
        ? { expectedCurrentDocumentId }
        : {}),
    });

    return;
  } catch (error) {
    initialError = error;
  }

  // A network failure may occur after the database commits.
  // Check the actual database status before retrying or cleaning up.
  let status: Awaited<
    ReturnType<typeof getParticipantDocumentUploadStatusAction>
  >;

  try {
    status = await getParticipantDocumentUploadStatusAction({
      documentId,
    });
  } catch {
    throw new Error(
      "The file reached Storage, but its finalization status could not be confirmed. " +
      "The reservation has been preserved; check its status before retrying the upload. " +
      getErrorMessage(initialError)
    );
  }

  if (status.uploadStatus === "READY") {
    return;
  }

  let finalizationError = initialError;

  if (status.uploadStatus === "PENDING") {
    try {
      await finalizeParticipantDocumentUploadAction({
        documentId,
        ...(expectedCurrentDocumentId
          ? { expectedCurrentDocumentId }
          : {}),
      });

      return;
    } catch (error) {
      finalizationError = error;
    }

    try {
      status = await getParticipantDocumentUploadStatusAction({
        documentId,
      });
    } catch {
      throw new Error(
        "Upload finalization could not be confirmed after retry. " +
        "The reservation has been preserved for recovery. " +
        getErrorMessage(finalizationError)
      );
    }

    if (status.uploadStatus === "READY") {
      return;
    }
  }

  // At this point the upload is not READY.
  // Cleanup is safe only after confirming its database state.
  try {
    await cleanupFailedUpload(documentId);
  } catch (cleanupError) {
    throw new Error(
      `Upload finalization failed: ${getErrorMessage(finalizationError)}. ` +
      `Cleanup also failed: ${getErrorMessage(cleanupError)}.`
    );
  }

  throw new Error(
    `The document could not be finalized and its failed upload was cleaned up. ` +
    getErrorMessage(finalizationError)
  );
}

/**
 * Uploads a participant document to private Supabase Storage.
 *
 * The database reserves the object path, the authenticated browser
 * client uploads the file, and a protected server action finalizes it.
 */
export async function uploadParticipantDocument(
  input: UploadParticipantDocumentInput
): Promise<UploadParticipantDocumentResult> {
  if (typeof window === "undefined") {
    throw new Error(
      "Participant document uploads are browser-only."
    );
  }

  validateUpload(input);

  const fileName = normalizeFileName(
    input.fileName,
    input.contentType
  );

  const reservation =
    await reserveParticipantDocumentUploadAction({
      participantId: input.participantId,
      documentType: input.type,
      fileName,
      contentType: input.contentType,
      sizeBytes: input.blob.size,
    });

  const supabase = createClient();

  const { error: uploadError } = await supabase.storage
    .from(reservation.bucket_id)
    .upload(
      reservation.object_path,
      input.blob,
      {
        contentType: input.contentType,
        upsert: false,
      }
    );

  if (uploadError) {
    try {
      await cleanupFailedUpload(reservation.document_id);
    } catch (cleanupError) {
      throw new Error(
        `Storage upload failed: ${uploadError.message}. ` +
        `Reservation cleanup failed: ${getErrorMessage(cleanupError)}.`
      );
    }

    throw new Error(
      `Storage upload failed: ${uploadError.message}`
    );
  }

  await finalizeWithRecovery(
    reservation.document_id,
    input.expectedCurrentDocumentId
  );

  return {
    documentId: reservation.document_id,
    reference: createSupabaseDocumentReference(reservation.document_id),
  };
}
