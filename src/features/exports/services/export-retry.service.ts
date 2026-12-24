import "server-only";

import { z } from "zod";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  validateExportConfiguration,
} from "./export-configuration.service";

import {
  secureExportRequestSchema,
} from "../schemas/secure-export.schema";

import type {
  SecureExportRequest,
} from "../types/secure-export.types";

const retryInputSchema = z
  .object({
    jobId: z.uuid(),
  })
  .strict();

export type ExportRetryConfiguration = Pick<
  SecureExportRequest,
  "configuration" | "options"
>;

export async function getExportRetryConfiguration(
  input: unknown
): Promise<ExportRetryConfiguration> {
  const { jobId } =
    retryInputSchema.parse(input);

  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  await authorizeAction(
    PERMISSIONS.EXPORTS_VIEW
  );

  const supabase = await createClient();

  const { data: job, error } =
    await supabase
      .from("export_jobs")
      .select(`
        id,
        edition_id,
        state_id,
        report_type,
        file_format,
        status,
        filters,
        generation_options,
        expires_at
      `)
      .eq("id", jobId)
      .eq("created_by", admin.id)
      .maybeSingle();

  if (error) {
    handleDatabaseError(error);
  }

  if (!job) {
    throw new BulkManagementError(
      "Export job unavailable.",
      "NOT_FOUND"
    );
  }

  const effectivelyExpired =
    job.status === "COMPLETED" &&
    job.expires_at !== null &&
    new Date(job.expires_at).getTime() <=
      Date.now();

  const canRetry =
    job.status === "FAILED" ||
    job.status === "EXPIRED" ||
    job.status === "CANCELLED" ||
    effectivelyExpired;

  if (!canRetry) {
    throw new BulkManagementError(
      "This report is not eligible for regeneration.",
      "CONFLICT"
    );
  }

  const configuration =
    await validateExportConfiguration({
      editionId: job.edition_id,
      stateId: job.state_id,
      reportType: job.report_type,
      fileFormat: job.file_format,
      filters: job.filters,
    });

  const parsed =
    secureExportRequestSchema.parse({
      requestId: crypto.randomUUID(),
      configuration,
      options:
        job.generation_options ?? {},
    });

  return {
    configuration: parsed.configuration,
    options: parsed.options,
  };
}