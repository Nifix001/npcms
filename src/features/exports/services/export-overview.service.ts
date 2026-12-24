import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  ExportOverview,
  ExportOverviewStatistics,
} from "../types/export-overview.types";

import type {
  ExportJobStatus,
} from "../types/export-job.types";

export async function getExportOverview(): Promise<ExportOverview> {
  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_VIEW
  );

  const supabase = await createClient();

  const now = new Date().toISOString();

  async function countJobs(
    status?: ExportJobStatus,
    expiry?: "active" | "expired"
  ): Promise<number> {
    let query = supabase
      .from("export_jobs")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("created_by", admin.id);

    if (status) {
      query = query.eq("status", status);
    }

    if (expiry === "active") {
      query = query.gt("expires_at", now);
    }

    if (expiry === "expired") {
      query = query.lte("expires_at", now);
    }

    const { count, error } = await query;

    if (error) {
      handleDatabaseError(error);
    }

    return count ?? 0;
  }

  const [
    pending,
    processing,
    completed,
    failed,
    cancelled,
    expired,
    expiredCompleted,
    recentResult,
  ] = await Promise.all([
    countJobs("PENDING"),
    countJobs("PROCESSING"),
    countJobs("COMPLETED", "active"),
    countJobs("FAILED"),
    countJobs("CANCELLED"),
    countJobs("EXPIRED"),
    countJobs("COMPLETED", "expired"),

    supabase
      .from("export_jobs")
      .select(`
        id,
        report_type,
        file_format,
        status,
        total_records,
        created_at,
        expires_at
      `)
      .eq("created_by", admin.id)
      .order("created_at", {
        ascending: false,
      })
      .order("id", {
        ascending: false,
      })
      .limit(5),
  ]);

  if (recentResult.error) {
    handleDatabaseError(recentResult.error);
  }

  const effectiveExpired =
    expired + expiredCompleted;

  const statistics: ExportOverviewStatistics = {
    total:
      pending +
      processing +
      completed +
      failed +
      cancelled +
      effectiveExpired,

    pending,
    processing,
    completed,
    failed,
    cancelled,

    expired: effectiveExpired,
  };

  const recentJobs = (recentResult.data ?? []).map(
    (job) => ({
      ...job,

      status:
        job.status === "COMPLETED" &&
        job.expires_at &&
        job.expires_at <= now
          ? ("EXPIRED" as const)
          : job.status,
    })
  );

  return {
    statistics,
    recentJobs,
    generatedAt: now,
  };
}