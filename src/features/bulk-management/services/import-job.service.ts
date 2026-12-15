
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
  createImportJobSchema,
  bulkJobFiltersSchema,
  jobIdSchema,
  importJobProgressSchema,
} from "../schemas/bulk-management.schema";

import {
  BulkManagementError,
  handleDatabaseError,
} from "../utils/bulk-management-error";

import type {
  ImportJob,
  ImportJobProgress,
  PaginatedResult,
} from "../types/bulk-management.types";


// =====================================================
// CREATE IMPORT JOB
// =====================================================

export async function createImportJob(
  input: unknown
): Promise<ImportJob> {
  const payload = createImportJobSchema.parse(input);

  await authorizeStateAction(
    PERMISSIONS.IMPORTS_CREATE,
    payload.stateId
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "create_import_job",
    {
      p_edition_id: payload.editionId,
      p_state_id: payload.stateId,
      p_file_name: payload.fileName,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to create import job.",
      "INTERNAL_ERROR"
    );
  }

  return data;
}


// =====================================================
// LIST IMPORT JOBS
// =====================================================

export async function listImportJobs(
  input: unknown = {}
): Promise<PaginatedResult<ImportJob>> {
  const filters = bulkJobFiltersSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.IMPORTS_VIEW
  );

  if (filters.stateId) {
    await authorizeStateAction(
      PERMISSIONS.IMPORTS_VIEW,
      filters.stateId
    );
  }

  const supabase = await createClient();

  const from =
    (filters.page - 1) * filters.pageSize;

  const to =
    from + filters.pageSize - 1;

  let query = supabase
    .from("import_jobs")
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
// GET SINGLE IMPORT JOB
// =====================================================

export async function getImportJob(
  input: unknown
): Promise<ImportJob> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.IMPORTS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("import_jobs")
    .select("*")
    .eq("id", jobId)
    .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Import job unavailable.",
      "NOT_FOUND"
    );
  }

  await authorizeStateAction(
    PERMISSIONS.IMPORTS_VIEW,
    data.state_id
  );

  return data;
}


// =====================================================
// GET IMPORT JOB PROGRESS
// =====================================================

export async function getImportJobProgress(
  input: unknown
): Promise<ImportJobProgress> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.IMPORTS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_import_job_progress",
    {
      p_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  const result =
    importJobProgressSchema.safeParse(data);

  if (!result.success) {
    throw new BulkManagementError(
      "Invalid import progress response.",
      "INTERNAL_ERROR"
    );
  }

  return result.data;
}


// =====================================================
// CANCEL IMPORT JOB
// =====================================================

export async function cancelImportJob(
  input: unknown
): Promise<ImportJob> {
  const jobId = jobIdSchema.parse(input);

  await authorizeAction(
    PERMISSIONS.IMPORTS_CANCEL
  );

  const job = await getImportJob(jobId);

  await authorizeStateAction(
    PERMISSIONS.IMPORTS_CANCEL,
    job.state_id
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "cancel_import_job",
    {
      p_job_id: jobId,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to cancel import job.",
      "INTERNAL_ERROR"
    );
  }

  return data;
}
