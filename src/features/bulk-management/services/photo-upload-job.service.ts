
import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  createPhotoUploadJobSchema,
  bulkJobFiltersSchema,
  jobIdSchema,
  photoUploadJobProgressSchema,
} from "../schemas/bulk-management.schema";

import {
  BulkManagementError,
  handleDatabaseError,
} from "../utils/bulk-management-error";

import type {
  PhotoUploadJob,
  PhotoUploadJobProgress,
  PaginatedResult,
} from "../types/bulk-management.types";


// =====================================================
// CREATE PHOTO UPLOAD JOB
// =====================================================

export async function createPhotoUploadJob(
  input: unknown
): Promise<PhotoUploadJob> {
  const payload =
    createPhotoUploadJobSchema.parse(input);

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_UPLOAD,
    payload.stateId
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "create_photo_upload_job",
    {
      p_edition_id: payload.editionId,
      p_state_id: payload.stateId,
      p_upload_method: payload.uploadMethod,

      ...(payload.importJobId
        ? {
            p_import_job_id: payload.importJobId,
          }
        : {}),
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to create photograph upload job.",
      "INTERNAL_ERROR"
    );
  }

  return data;
}


// =====================================================
// LIST PHOTO UPLOAD JOBS
// =====================================================

export async function listPhotoUploadJobs(
  input: unknown = {}
): Promise<PaginatedResult<PhotoUploadJob>> {
  const filters = bulkJobFiltersSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.PHOTOS_VIEW
  );

  if (filters.stateId) {
    await authorizeStateAction(
      PERMISSIONS.PHOTOS_VIEW,
      filters.stateId
    );
  }

  const supabase = await createClient();

  const from =
    (filters.page - 1) * filters.pageSize;

  const to =
    from + filters.pageSize - 1;

  let query = supabase
    .from("photo_upload_jobs")
    .select("*", { count: "exact" });

  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new BulkManagementError(
        "State assignment is unavailable.",
        "FORBIDDEN"
      );
    }

    query = query.eq(
      "state_id",
      admin.stateUuid
    );
  } else if (filters.stateId) {
    query = query.eq(
      "state_id",
      filters.stateId
    );
  }

  if (filters.editionId) {
    query = query.eq(
      "edition_id",
      filters.editionId
    );
  }

  if (filters.status) {
    query = query.eq(
      "status",
      filters.status
    );
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) {
    handleDatabaseError(error);
  }

  const total = count ?? 0;

  return {
    data: data ?? [],
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil(
      total / filters.pageSize
    ),
  };
}


// =====================================================
// GET SINGLE PHOTO UPLOAD JOB
// =====================================================

export async function getPhotoUploadJob(
  input: unknown
): Promise<PhotoUploadJob> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.PHOTOS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("photo_upload_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Photograph upload job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_VIEW,
    data.state_id
  );

  return data;
}


// =====================================================
// GET PHOTO UPLOAD JOB PROGRESS
// =====================================================

export async function getPhotoUploadJobProgress(
  input: unknown
): Promise<PhotoUploadJobProgress> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.PHOTOS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_photo_upload_job_progress",
    {
      p_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    photoUploadJobProgressSchema.safeParse(data);

  if (!result.success) {
    throw new BulkManagementError(
      "Invalid photograph upload progress response.",
      "INTERNAL_ERROR"
    );
  }

  return result.data;
}


// =====================================================
// CANCEL PHOTO UPLOAD JOB
// =====================================================

export async function cancelPhotoUploadJob(
  input: unknown
): Promise<PhotoUploadJob> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.PHOTOS_CANCEL
  );

  const job = await getPhotoUploadJob(jobId);

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_CANCEL,
    job.state_id
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "cancel_photo_upload_job",
    {
      p_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to cancel photograph upload job.",
      "INTERNAL_ERROR"
    );
  }

  return data;
}
