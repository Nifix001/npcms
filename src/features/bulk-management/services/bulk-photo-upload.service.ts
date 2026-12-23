import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "../utils/bulk-management-error";

import {
  verifyStoredPassportPhoto,
} from "../utils/verify-stored-passport-photo";

import {
  prepareBulkPhotoJobSchema,
  reserveBulkPhotoItemSchema,
  bulkPhotoItemIdSchema,
  bulkPhotoJobIdSchema,
  preparedBulkPhotoJobSchema,
  bulkPhotoReservationSchema,
} from "../schemas/bulk-photo-upload.schema";

import type { Json } from "@/types/database.types";


async function getAuthorizedItem(
  itemId: string
) {
  const admin = await authorizeAction(
    PERMISSIONS.PHOTOS_UPLOAD
  );

  const supabase = await createClient();

  const {
    data: item,
    error: itemError,
  } = await supabase
    .from("photo_upload_job_items")
    .select("*")
    .eq("id", itemId)
    .maybeSingle();

  if (itemError) {
    handleDatabaseError(itemError);
  }

  if (!item) {
    throw new BulkManagementError(
      "Photograph upload item unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    item.state_id
  );

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("photo_upload_jobs")
    .select("*")
    .eq("id", item.photo_upload_job_id)
    .eq("created_by", admin.id)
    .maybeSingle();

  if (jobError) {
    handleDatabaseError(jobError);
  }

  if (
    !job ||
    job.state_id !== item.state_id ||
    job.edition_id !== item.edition_id
  ) {
    throw new BulkManagementError(
      "Photograph upload job unavailable.",
      "FORBIDDEN"
    );
  }

  return {
    admin,

    supabase,

    item,

    job,
  };
}


export async function prepareBulkPhotoJob(
  input: unknown
) {
  const parsed =
    prepareBulkPhotoJobSchema.parse(input);

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    parsed.stateId
  );

  const supabase = await createClient();

  const {
    data,
    error,
  } = await supabase.rpc(
    "prepare_bulk_photo_upload_job_idempotent",
    {
      p_request_id: parsed.requestId,

      p_edition_id: parsed.editionId,

      p_state_id: parsed.stateId,

      p_upload_method: parsed.uploadMethod,

      p_import_job_id:
        parsed.importJobId as string,

      p_items: parsed.items as Json,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return preparedBulkPhotoJobSchema.parse(
    data
  );
}


export async function reserveBulkPhotoItem(
  input: unknown
) {
  const parsed =
    reserveBulkPhotoItemSchema.parse(input);

  const {
    supabase,
    item,
    job,
  } = await getAuthorizedItem(
    parsed.itemId
  );

  if (
    job.status !== "PROCESSING" ||
    !["MATCHED", "UPLOADING"].includes(
      item.status
    )
  ) {
    throw new BulkManagementError(
      "Photograph cannot be reserved.",
      "CONFLICT"
    );
  }

  const {
    data,
    error,
  } = await supabase.rpc(
    "reserve_bulk_photo_upload_item",
    {
      p_item_id: parsed.itemId,

      p_file_size: parsed.fileSize,

      p_file_hash: parsed.fileHash,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return bulkPhotoReservationSchema.parse(
    data
  );
}


export async function finalizeBulkPhotoItem(
  input: unknown
) {
  const { itemId } =
    bulkPhotoItemIdSchema.parse(input);

  const {
    admin,
    item,
    job,
  } = await getAuthorizedItem(itemId);

  // Recover successful finalization after
  // an interrupted server response.
  if (
    item.status === "UPLOADED" &&
    item.document_id
  ) {
    return {
      documentId: item.document_id,
    };
  }

  if (
    job.status !== "PROCESSING" ||
    item.status !== "UPLOADING" ||
    !item.document_id ||
    !item.file_hash ||
    !item.file_size ||
    !item.storage_path
  ) {
    throw new BulkManagementError(
      "Photograph is not ready for finalization.",
      "CONFLICT"
    );
  }

  // The privileged client is created only
  // after administrator authorization.
  const privileged =
    createPrivilegedClient();

  const {
    data: document,
    error: documentError,
  } = await privileged
    .from("participant_documents")
    .select("*")
    .eq("id", item.document_id)
    .eq("participant_id", item.participant_id!)
    .eq("state_id", item.state_id)
    .eq("uploaded_by", admin.id)
    .eq("document_type", "PASSPORT_PHOTO")
    .eq("upload_status", "PENDING")
    .maybeSingle();

  if (documentError) {
    handleDatabaseError(documentError);
  }

  if (
    !document ||
    document.bucket_id !== "participant-photos" ||
    document.object_path !== item.storage_path ||
    document.size_bytes !== item.file_size ||
    document.content_type !== "image/jpeg" ||
    document.storage_deleted_at !== null
  ) {
    throw new BulkManagementError(
      "Invalid photograph reservation.",
      "CONFLICT"
    );
  }

  const {
    data: blob,
    error: storageError,
  } = await privileged.storage
    .from(document.bucket_id)
    .download(document.object_path);

  if (storageError || !blob) {
    throw new BulkManagementError(
      "Stored photograph could not be retrieved.",
      "CONFLICT"
    );
  }

  let verified;

  try {
    verified =
      await verifyStoredPassportPhoto({
        blob,

        expectedSize: item.file_size,

        expectedHash: item.file_hash,
      });
  } catch {
    throw new BulkManagementError(
      "Stored photograph failed integrity verification.",
      "VALIDATION_ERROR"
    );
  }

  const {
    data: documentId,
    error: finalizeError,
  } = await privileged.rpc(
    "finalize_bulk_photo_upload_item",
    {
      p_actor_id: admin.id,

      p_item_id: item.id,

      p_verified_hash: verified.sha256,
    }
  );

  if (finalizeError) {
    handleDatabaseError(finalizeError);
  }

  if (!documentId) {
    throw new BulkManagementError(
      "Photograph finalization could not be confirmed.",
      "INTERNAL_ERROR"
    );
  }

  return {
    documentId,
  };
}


export async function skipBulkPhotoItem(
  input: unknown
) {
  const { itemId } =
    bulkPhotoItemIdSchema.parse(input);

  const {
    supabase,
    item,
  } = await getAuthorizedItem(itemId);

  if (item.status === "SKIPPED") {
    return {
      skipped: true,
    };
  }

  if (
    item.status !== "MATCHED" ||
    item.document_id !== null
  ) {
    throw new BulkManagementError(
      "Reserved photographs require recovery.",
      "CONFLICT"
    );
  }

  const { error } = await supabase.rpc(
    "skip_bulk_photo_upload_item",
    {
      p_item_id: itemId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return {
    skipped: true,
  };
}


export async function completeBulkPhotoJob(
  input: unknown
) {
  const { jobId } =
    bulkPhotoJobIdSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.PHOTOS_UPLOAD
  );

  const supabase = await createClient();

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("photo_upload_jobs")
    .select("*")
    .eq("id", jobId)
    .eq("created_by", admin.id)
    .maybeSingle();

  if (jobError) {
    handleDatabaseError(jobError);
  }

  if (!job) {
    throw new BulkManagementError(
      "Photograph upload job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    job.state_id
  );

  const {
    data,
    error,
  } = await supabase.rpc(
    "complete_bulk_photo_upload_job",
    {
      p_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return data;
}