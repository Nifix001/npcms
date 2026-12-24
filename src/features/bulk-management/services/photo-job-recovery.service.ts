import "server-only";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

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

const recoveryInputSchema = z.object({
  jobId: z.string().uuid(),
}).strict();

export async function getPhotoJobRecoveryDetails(
  input: unknown
) {
  const { jobId } =
    recoveryInputSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.PHOTOS_VIEW
  );

  const supabase = await createClient();

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("photo_upload_jobs")
    .select(`
      id,
      state_id,
      edition_id,
      status,
      created_by,
      total_files,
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
      "Photograph job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.PHOTOS_VIEW,
    job.state_id
  );

  const {
    data: items,
    error: itemsError,
  } = await supabase
    .from("photo_upload_job_items")
    .select(`
  id,
  participant_id,
  original_filename,
  status,
  retry_count,
  document_id,
  error_message,
  uploaded_at,
  updated_at
`)
    .eq("photo_upload_job_id", job.id)
    .eq("state_id", job.state_id)
    .eq("edition_id", job.edition_id)
    .order("created_at", {
      ascending: true,
    })
    .order("id", {
      ascending: true,
    })
    .limit(500);

  if (itemsError) {
    handleDatabaseError(itemsError);
  }

  const {
    data: progress,
    error: progressError,
  } = await supabase.rpc(
    "get_photo_upload_job_progress",
    {
      p_job_id: job.id,
    }
  );

  if (progressError) {
    handleDatabaseError(progressError);
  }

 return {
  job,

  items: items ?? [],

  progress,

  isOwner:
    job.created_by === admin.id,

  canRecover:
    job.created_by === admin.id &&
    job.status === "PROCESSING",
};
}

export type PhotoJobRecoveryDetails =
  Awaited<
    ReturnType<typeof getPhotoJobRecoveryDetails>
  >;