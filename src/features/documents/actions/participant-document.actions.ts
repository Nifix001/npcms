"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

const reservationSchema = z.object({
  participantId: z.string().uuid(),
  documentType: z.enum([
    "PASSPORT_PHOTO",
    "SIGNED_REGISTRATION_FORM",
    "BIOMETRIC_EXEMPTION_EVIDENCE",
  ]),
  fileName: z.string().trim().min(1).max(255),
  contentType: z.enum([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
  ]),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

const documentIdSchema = z.object({
  documentId: z.string().uuid(),
});

/**
 * Reserve a private Storage object path.
 * The database determines the bucket and participant state.
 */
export async function reserveParticipantDocumentUploadAction(
  input: unknown
) {
  await requireAdmin();

  const values = reservationSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "reserve_participant_document_upload",
    {
      p_participant_id: values.participantId,
      p_document_type: values.documentType,
      p_file_name: values.fileName,
      p_content_type: values.contentType,
      p_size_bytes: values.sizeBytes,
    }
  );

  if (error) throwDatabaseError(error);

  const reservation = data?.[0];

  if (!reservation) {
    throw new Error("Could not reserve the document upload.");
  }

  return reservation;
}

/**
 * Finalize an upload after the browser has successfully
 * uploaded its object to private Supabase Storage.
 */
export async function finalizeParticipantDocumentUploadAction(
  input: unknown
) {
  await requireAdmin();

  const values = z.object({
    documentId: z.string().uuid(),
    expectedCurrentDocumentId: z.string().uuid().optional(),
  }).parse(input);

  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "finalize_participant_document_upload",
    {
      p_document_id: values.documentId,
      ...(values.expectedCurrentDocumentId
        ? {
            p_expected_current_document_id:
              values.expectedCurrentDocumentId,
          }
        : {}),
    }
  );

  if (error) throwDatabaseError(error);

  return {
    success: true,
    documentId: values.documentId,
  };
}

/**
 * Mark an unsuccessful upload as FAILED.
 */
export async function failParticipantDocumentUploadAction(
  input: unknown
) {
  await requireAdmin();

  const { documentId } = documentIdSchema.parse(input);
  const supabase = await createClient();

  const { error } = await supabase.rpc(
    "fail_participant_document_upload",
    {
      p_document_id: documentId,
    }
  );

  if (error) throwDatabaseError(error);

  return { success: true, documentId };
}

/**
 * Create a short-lived signed URL for a current,
 * finalized document belonging to the expected participant and type.
 */
const signedUrlSchema = z.object({
  documentId: z.string().uuid(),
  participantId: z.string().uuid(),
  documentType: z.enum([
    "PASSPORT_PHOTO",
    "SIGNED_REGISTRATION_FORM",
    "BIOMETRIC_EXEMPTION_EVIDENCE",
  ]),
});

export async function getParticipantDocumentUrlAction(
  input: unknown
) {
  await requireAdmin();

  const values = signedUrlSchema.parse(input);
  const supabase = await createClient();

  const { data: document, error } = await supabase
    .from("participant_documents")
    .select(`
      id,
      participant_id,
      document_type,
      state_id,
      bucket_id,
      object_path,
      file_name,
      content_type,
      size_bytes
    `)
    .eq("id", values.documentId)
    .eq("participant_id", values.participantId)
    .eq("document_type", values.documentType)
    .eq("upload_status", "READY")
    .eq("is_current", true)
    .is("storage_deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  if (!document) {
    throw new Error("Current participant document not found.");
  }

  await requireStateAccess(document.state_id);

  const { data, error: storageError } = await supabase
    .storage
    .from(document.bucket_id)
    .createSignedUrl(document.object_path, 300);

  if (storageError) throwDatabaseError(storageError);

  if (!data?.signedUrl) {
    throw new Error("Could not create document access URL.");
  }

  return {
    documentId: document.id,
    participantId: document.participant_id,
    documentType: document.document_type,
    signedUrl: data.signedUrl,
    fileName: document.file_name,
    contentType: document.content_type,
    sizeBytes: document.size_bytes,
    expiresInSeconds: 300,
  };
}

/**
 * Remove a failed upload or a replaced historical document.
 * Current documents cannot be removed through this action.
 */
export async function cleanupParticipantDocumentAction(
  input: unknown
) {
  const admin = await requireAdmin();

  const { documentId } = documentIdSchema.parse(input);
  const supabase = await createClient();

  const { data: document, error } = await supabase
    .from("participant_documents")
    .select(`
      id,
      state_id,
      bucket_id,
      object_path,
      uploaded_by,
      upload_status,
      is_current,
      replaced_at,
      storage_deleted_at
    `)
    .eq("id", documentId)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  if (!document) {
    throw new Error("Participant document not found.");
  }

  await requireStateAccess(document.state_id);

  if (document.storage_deleted_at) {
    return { success: true, documentId };
  }

  const isUploader = document.uploaded_by === admin.id;

  if (document.upload_status === "PENDING") {
    if (!isUploader) {
      throw new Error("Only the uploading administrator can clean up this upload.");
    }

    const { error: failError } = await supabase.rpc(
      "fail_participant_document_upload",
      { p_document_id: documentId }
    );

    if (failError) throwDatabaseError(failError);
  } else if (document.upload_status === "FAILED") {
    if (!isUploader) {
      throw new Error("Only the uploading administrator can clean up this failed upload.");
    }
  } else if (
    document.upload_status === "READY" &&
    document.is_current === false &&
    document.replaced_at !== null
  ) {
    // Authorized administrators can clean up replaced files
    // within their permitted state jurisdiction.
  } else {
    throw new Error("Current documents cannot be deleted.");
  }

  const { error: removeError } = await supabase.storage
    .from(document.bucket_id)
    .remove([document.object_path]);

  if (removeError) throwDatabaseError(removeError);

  const { error: markError } = await supabase.rpc(
    "mark_participant_document_storage_deleted",
    { p_document_id: documentId }
  );

  if (markError) throwDatabaseError(markError);

  return { success: true, documentId };
}

/**
 * Check the finalization state of an upload owned by
 * the authenticated administrator.
 */
export async function getParticipantDocumentUploadStatusAction(
  input: unknown
) {
  const admin = await requireAdmin();

  const { documentId } = documentIdSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("participant_documents")
    .select("upload_status, is_current, replaced_at")
    .eq("id", documentId)
    .eq("uploaded_by", admin.id)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  if (!data) {
    throw new Error("Upload reservation not found.");
  }

  return {
    uploadStatus: data.upload_status,
    isCurrent: data.is_current,
    replacedAt: data.replaced_at,
  };
}
