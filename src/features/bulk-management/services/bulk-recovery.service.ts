import "server-only";

import { z } from "zod";

import {
  createClient,
} from "@/lib/supabase/server";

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

const itemSchema = z.object({
  itemId: z.string().uuid(),
}).strict();

const jobSchema = z.object({
  jobId: z.string().uuid(),
}).strict();

const importDetailsSchema = z.object({
  jobId: z.string().uuid(),

  page: z.number().int().min(1).max(100)
    .default(1),

  pageSize: z.number().int().min(1).max(100)
    .default(20),
}).strict();


async function requireOwnedPhotoJob(
  jobId: string
) {
  const admin = await authorizeAction(
    PERMISSIONS.PHOTOS_UPLOAD
  );

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("photo_upload_jobs")
    .select("*")
    .eq("id", jobId)
    .eq("created_by", admin.id)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Photograph job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    data.state_id
  );

  return {
    admin,
    supabase,
    job: data,
  };
}


async function requireOwnedPhotoItem(
  itemId: string
) {
  await authorizeAction(
    PERMISSIONS.PHOTOS_UPLOAD
  );

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("photo_upload_job_items")
    .select("*")
    .eq("id", itemId)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Photograph item unavailable.",
      "NOT_FOUND"
    );
  }

  const context =
    await requireOwnedPhotoJob(
      data.photo_upload_job_id
    );

  if (
    data.state_id !== context.job.state_id ||
    data.edition_id !== context.job.edition_id
  ) {
    throw new BulkManagementError(
      "Photograph item scope mismatch.",
      "FORBIDDEN"
    );
  }

  return {
    ...context,
    item: data,
  };
}


export async function recordPhotoRecoveryAttempt(
  input: unknown
) {
  const { itemId } = itemSchema.parse(input);

  const { supabase } =
    await requireOwnedPhotoItem(itemId);

  const { data, error } = await supabase.rpc(
    "record_bulk_photo_retry",
    {
      p_item_id: itemId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return {
    retryCount: data,
  };
}


export async function createPhotoRetryJob(
  input: unknown
) {
  const { jobId } = jobSchema.parse(input);

  const { supabase } =
    await requireOwnedPhotoJob(jobId);

  const { data, error } = await supabase.rpc(
    "create_photo_retry_job",
    {
      p_source_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return z.object({
    jobId: z.string().uuid(),
    status: z.string(),
  }).parse(data);
}


export async function abandonPhotoReservation(
  input: unknown
) {
  const { itemId } = itemSchema.parse(input);

  const { supabase } =
    await requireOwnedPhotoItem(itemId);

  const { data, error } = await supabase.rpc(
    "abandon_bulk_photo_item",
    {
      p_item_id: itemId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return z.object({
    itemId: z.string().uuid(),
    documentId: z.string().uuid(),
    status: z.literal("FAILED"),
  }).parse(data);
}


export async function cleanupFailedPhotoReservation(
  input: unknown
) {
  const { itemId } = itemSchema.parse(input);

  const {
    admin,
    supabase,
    item,
  } = await requireOwnedPhotoItem(itemId);

  if (
    item.status !== "FAILED" ||
    !item.document_id
  ) {
    throw new BulkManagementError(
      "No failed reservation is available for cleanup.",
      "CONFLICT"
    );
  }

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
    .eq("upload_status", "FAILED")
    .eq("is_current", false)
    .maybeSingle();

  if (documentError) {
    handleDatabaseError(documentError);
  }

  if (
    !document ||
    document.bucket_id !== "participant-photos" ||
    document.object_path !== item.storage_path
  ) {
    throw new BulkManagementError(
      "Document is not eligible for cleanup.",
      "CONFLICT"
    );
  }

  if (document.storage_deleted_at) {
    return {
      cleaned: true,
      alreadyCleaned: true,
    };
  }

  // Allow outstanding Storage requests time to finish.
  const inactiveMilliseconds =
    Date.now() -
    new Date(item.updated_at).getTime();

  if (
    inactiveMilliseconds <
    30 * 60 * 1000
  ) {
    throw new BulkManagementError(
      "Cleanup is available after 30 minutes of inactivity.",
      "CONFLICT"
    );
  }

  // Delete through the Storage API.
  // Never delete storage.objects rows directly.

  const { error: storageError } =
    await privileged.storage
      .from(document.bucket_id)
      .remove([document.object_path]);

  if (storageError) {
    throw new BulkManagementError(
      "Storage cleanup could not be confirmed.",
      "CONFLICT"
    );
  }

  // Existing RPC independently verifies that
  // the Storage object no longer exists.

  const { error: markError } =
    await supabase.rpc(
      "mark_participant_document_storage_deleted",
      {
        p_document_id: document.id,
      }
    );

  if (markError) {
    handleDatabaseError(markError);
  }

  return {
    cleaned: true,
    alreadyCleaned: false,
  };
}


export async function getImportJobRowDetails(
  input: unknown
) {
  const {
    jobId,
    page,
    pageSize,
  } = importDetailsSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.IMPORTS_VIEW
  );

  const supabase = await createClient();

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("import_jobs")
    .select(`
      id,
      state_id,
      edition_id,
      file_name,
      status,
      total_rows,
      validation_summary,
      created_at,
      completed_at
    `)
    .eq("id", jobId)
    .maybeSingle();

  if (jobError) {
    handleDatabaseError(jobError);
  }

  if (!job) {
    throw new BulkManagementError(
      "Import job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.IMPORTS_VIEW,
    job.state_id
  );

  const from = (page - 1) * pageSize;

  const to = from + pageSize - 1;

  const {
    data: rows,
    count,
    error: rowsError,
  } = await supabase
    .from("import_job_rows")
    .select(`
      id,
      row_number,
      participant_reference,
      participant_id,
      passport_filename,
      status,
      validation_errors,
      requires_manual_review
    `, {
      count: "exact",
    })
    .eq("import_job_id", job.id)
    .eq("state_id", job.state_id)
    .eq("edition_id", job.edition_id)
    .order("row_number", {
      ascending: true,
    })
    .range(from, to);

  if (rowsError) {
    handleDatabaseError(rowsError);
  }

  const total = count ?? 0;

  return {
    job,

    rows: rows ?? [],

    total,

    page,

    pageSize,

    totalPages: Math.max(
      1,
      Math.ceil(total / pageSize)
    ),
  };
}