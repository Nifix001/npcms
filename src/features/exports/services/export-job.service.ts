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
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  createExportJobSchema,
  exportJobFiltersSchema,
  exportJobIdSchema,
} from "../schemas/export-job.schema";

import type {
  ExportJobHistoryResult,
} from "../types/export-job.types";


export async function createExportJob(
  input: unknown
) {
  const payload =
    createExportJobSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  if (payload.stateId) {
    await authorizeStateAction(
      PERMISSIONS.EXPORTS_CREATE,
      payload.stateId
    );
  } else if (
    admin.role !== "SUPER_ADMIN" &&
    admin.role !== "NATIONAL_ADMIN"
  ) {
    throw new BulkManagementError(
      "National exports are not permitted.",
      "FORBIDDEN"
    );
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.rpc(
      "create_export_job",
      {
        p_request_id: payload.requestId,

        p_edition_id: payload.editionId,

        // PostgreSQL accepts null for national scope.
        // Generated RPC types may omit SQL nullability.
        p_state_id:
          payload.stateId as string,

        p_report_type: payload.reportType,

        p_file_format: payload.fileFormat,

        p_filters: {},
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Export job could not be created.",
      "INTERNAL_ERROR"
    );
  }

  return {
    id: data.id,
    status: data.status,
    createdAt: data.created_at,
  };
}


export async function listExportJobs(
  input: unknown = {}
): Promise<ExportJobHistoryResult> {
  const filters =
    exportJobFiltersSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_VIEW
  );

  const supabase = await createClient();

  const from =
    (filters.page - 1) * filters.pageSize;

  const to =
    from + filters.pageSize - 1;

  let query = supabase
    .from("export_jobs")
    .select(`
      id,
      edition_id,
      state_id,
      report_type,
      file_format,
      status,
      total_records,
      file_name,
      file_size_bytes,
      created_at,
      started_at,
      completed_at,
      expires_at
    `, {
      count: "exact",
    })
    .eq("created_by", admin.id);

  if (filters.status) {
    query = query.eq(
      "status",
      filters.status
    );
  }

  if (filters.reportType) {
    query = query.eq(
      "report_type",
      filters.reportType
    );
  }

  const {
    data,
    count,
    error,
  } = await query
    .order("created_at", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    })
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

    totalPages: Math.max(
      1,
      Math.ceil(
        total / filters.pageSize
      )
    ),
  };
}


export async function cancelExportJob(
  input: unknown
) {
  const { jobId } =
    exportJobIdSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  const supabase = await createClient();

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("export_jobs")
    .select("id,state_id,created_by")
    .eq("id", jobId)
    .eq("created_by", admin.id)
    .maybeSingle();

  if (jobError) {
    handleDatabaseError(jobError);
  }

  if (!job) {
    throw new BulkManagementError(
      "Export job unavailable.",
      "NOT_FOUND"
    );
  }

  if (job.state_id) {
    await authorizeStateAction(
      PERMISSIONS.EXPORTS_CREATE,
      job.state_id
    );
  } else if (
    admin.role !== "SUPER_ADMIN" &&
    admin.role !== "NATIONAL_ADMIN"
  ) {
    throw new BulkManagementError(
      "National export access denied.",
      "FORBIDDEN"
    );
  }

  const { data, error } =
    await supabase.rpc(
      "cancel_export_job",
      {
        p_job_id: job.id,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Export cancellation could not be confirmed.",
      "INTERNAL_ERROR"
    );
  }

  return {
    id: data.id,
    status: data.status,
  };
}