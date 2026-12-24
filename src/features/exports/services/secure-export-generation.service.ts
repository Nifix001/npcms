import "server-only";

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

import {
  participantExportRequestSchema,
} from "../schemas/participant-export.schema";

import {
  aggregateExportRequestSchema,
} from "../schemas/aggregate-export.schema";

import {
  complianceExportRequestSchema,
} from "../schemas/compliance-export.schema";

import {
  pdfExportRequestSchema,
} from "../schemas/pdf-export.schema";

import {
  DEFAULT_PARTICIPANT_EXPORT_COLUMNS,
} from "../constants/participant-export.constants";

import {
  AGGREGATE_REPORT_TYPES,
} from "../constants/aggregate-export.constants";

import {
  getParticipantExportData,
} from "./participant-export-data.service";

import {
  generateParticipantExcel,
} from "./participant-excel.service";

import {
  generateParticipantCsv,
} from "./participant-csv.service";

import {
  getAggregateExportData,
} from "./aggregate-export-data.service";

import {
  generateAggregateExcel,
  generateAggregateCsv,
} from "./aggregate-export-file.service";

import {
  getComplianceExportData,
} from "./compliance-export-data.service";

import {
  generateComplianceExcel,
  generateComplianceCsv,
} from "./compliance-export-file.service";

import {
  getPdfExportData,
} from "./pdf-export-data.service";

import {
  generatePdfExport,
} from "./pdf-export-file.service";

import type {
  SecureExportRequest,
  SecureExportResult,
  GeneratedExportFile,
} from "../types/secure-export.types";

import type {
  Json,
} from "@/types/database.types";

const STORAGE_BUCKET =
  "generated-exports";

const MAX_FILE_SIZE =
  4 * 1024 * 1024;

function toJson(value: unknown): Json {
  return JSON.parse(
    JSON.stringify(value)
  ) as Json;
}

// ==========================================
// VALIDATE REPORT-SPECIFIC OPTIONS
// ==========================================

function prepareGenerator(
  request: SecureExportRequest
): () => Promise<GeneratedExportFile> {
  const {
    configuration,
    options,
  } = request;

  if (
    configuration.fileFormat === "PDF"
  ) {
    const payload =
      pdfExportRequestSchema.parse({
        configuration,

        orientation:
          options.orientation ?? "landscape",

        outstandingOnly:
          options.outstandingOnly ?? false,
      });

    return async () => {
      const dataset =
        await getPdfExportData(payload);

      return generatePdfExport(
        dataset,
        payload.orientation,
        configuration.reportType
      );
    };
  }

  if (
    configuration.reportType ===
    "PARTICIPANTS"
  ) {
    const payload =
      participantExportRequestSchema.parse({
        configuration,

        columns:
          options.columns ??
          DEFAULT_PARTICIPANT_EXPORT_COLUMNS,

        includeSportEntries:
          options.includeSportEntries ?? true,
      });

    return async () => {
      const dataset =
        await getParticipantExportData(
          payload
        );

      return configuration.fileFormat === "XLSX"
        ? generateParticipantExcel(
            dataset,
            payload
          )
        : generateParticipantCsv(
            dataset,
            payload
          );
    };
  }

  if (
    AGGREGATE_REPORT_TYPES.some(
      (report) =>
        report === configuration.reportType
    )
  ) {
    const payload =
      aggregateExportRequestSchema.parse({
        configuration,
      });

    return async () => {
      const dataset =
        await getAggregateExportData(
          payload
        );

      const file =
        configuration.fileFormat === "XLSX"
          ? await generateAggregateExcel(
              dataset
            )
          : generateAggregateCsv(
              dataset
            );

      return {
        buffer: file.buffer,

        fileName: file.fileName,

        contentType: file.contentType,

        totalRecords: file.totalRows,
      };
    };
  }

  const payload =
    complianceExportRequestSchema.parse({
      configuration,

      outstandingOnly:
        options.outstandingOnly ?? false,
    });

  return async () => {
    const dataset =
      await getComplianceExportData(
        payload
      );

    return configuration.fileFormat === "XLSX"
      ? generateComplianceExcel(dataset)
      : generateComplianceCsv(dataset);
  };
}

// ==========================================
// SECURE GENERATION LIFECYCLE
// ==========================================

export async function generateSecureExport(
  input: unknown
): Promise<SecureExportResult> {
  const admin =
    await authorizeAction(
      PERMISSIONS.EXPORTS_CREATE
    );

  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const request =
    secureExportRequestSchema.parse(
      input
    );

  const configuration =
    await validateExportConfiguration(
      request.configuration
    );

  const generate =
    prepareGenerator({
      ...request,
      configuration,
    });

  const supabase =
    await createClient();

  const privileged =
    createPrivilegedClient();

  // Recover requests abandoned by
  // previous interrupted executions.
  const {
    error: recoveryError,
  } = await privileged.rpc(
    "recover_stale_export_jobs",
    {
      p_actor_id: admin.id,
    }
  );

  if (recoveryError) {
    handleDatabaseError(recoveryError);
  }

  // Create an authorized job using the
  // authenticated Supabase client.
  const {
    data: job,
    error: createError,
  } = await supabase.rpc(
    "create_export_job",
    {
      p_request_id:
        request.requestId,

      p_edition_id:
        configuration.editionId,

      p_state_id:
        configuration.stateId as string,

      p_report_type:
        configuration.reportType,

      p_file_format:
        configuration.fileFormat,

      p_filters:
        toJson(configuration.filters),
    }
  );

  if (createError) {
    handleDatabaseError(createError);
  }

  if (!job) {
    throw new BulkManagementError(
      "Unable to create export job.",
      "INTERNAL_ERROR"
    );
  }

  if (job.status !== "PENDING") {
    throw new BulkManagementError(
      "This export request has already been submitted. Check your export history.",
      "CONFLICT"
    );
  }

  // Claim the job atomically.
  const {
    data: claimedJob,
    error: claimError,
  } = await privileged.rpc(
    "claim_export_job",
    {
      p_job_id: job.id,

      p_actor_id: admin.id,

      p_options:
        toJson(request.options),
    }
  );

  if (claimError) {
    handleDatabaseError(claimError);
  }

  if (!claimedJob?.generation_token) {
    throw new BulkManagementError(
      "Unable to claim export job.",
      "INTERNAL_ERROR"
    );
  }

  const generationToken =
    claimedJob.generation_token;

  const storagePath =
    `${admin.id}/${job.id}/report.${
      configuration.fileFormat.toLowerCase()
    }`;

  let uploadAttempted = false;

  try {
    // All data queries remain authenticated
    // and subject to the existing RLS policies.
    const file = await generate();

    if (
      file.buffer.byteLength === 0 ||
      file.buffer.byteLength > MAX_FILE_SIZE
    ) {
      throw new BulkManagementError(
        "Generated file exceeds the supported size limit.",
        "VALIDATION_ERROR"
      );
    }

    uploadAttempted = true;

    const {
      error: uploadError,
    } = await privileged.storage
      .from(STORAGE_BUCKET)
      .upload(
        storagePath,
        file.buffer,
        {
          contentType:
            file.contentType.split(";")[0],

          cacheControl: "0",

          upsert: false,
        }
      );

    if (uploadError) {
      throw new BulkManagementError(
        "Unable to store generated report.",
        "INTERNAL_ERROR"
      );
    }

    const {
      data: completedJob,
      error: completeError,
    } = await privileged.rpc(
      "complete_export_job",
      {
        p_job_id: job.id,

        p_actor_id: admin.id,

        p_generation_token:
          generationToken,

        p_file_name:
          file.fileName,

        p_storage_path:
          storagePath,

        p_file_size:
          file.buffer.byteLength,

        p_total_records:
          file.totalRecords,
      }
    );

    if (completeError) {
      handleDatabaseError(completeError);
    }

    if (
      !completedJob ||
      !completedJob.expires_at
    ) {
      throw new BulkManagementError(
        "Unable to finalize export job.",
        "INTERNAL_ERROR"
      );
    }

    return {
      jobId: completedJob.id,

      status: "COMPLETED",

      fileName: file.fileName,

      totalRecords:
        file.totalRecords,

      expiresAt:
        completedJob.expires_at,
    };
  } catch (error) {
    // Reconcile the database status before
    // attempting cleanup. The completion
    // transaction may have succeeded even
    // if its response was interrupted.
    const {
      data: currentJob,
      error: lookupError,
    } = await privileged
      .from("export_jobs")
      .select(`
        id,
        status,
        file_name,
        total_records,
        expires_at,
        generation_token
      `)
      .eq("id", job.id)
      .eq("created_by", admin.id)
      .maybeSingle();

    if (
      !lookupError &&
      currentJob?.status === "COMPLETED" &&
      currentJob.file_name &&
      currentJob.expires_at
    ) {
      return {
        jobId: currentJob.id,

        status: "COMPLETED",

        fileName:
          currentJob.file_name,

        totalRecords:
          currentJob.total_records,

        expiresAt:
          currentJob.expires_at,
      };
    }

    if (
      !lookupError &&
      currentJob?.status === "PROCESSING" &&
      currentJob.generation_token === generationToken
    ) {
      const {
        error: failureError,
      } = await privileged.rpc(
        "fail_export_job",
        {
          p_job_id: job.id,

          p_actor_id: admin.id,

          p_generation_token:
            generationToken,
        }
      );

      if (!failureError && uploadAttempted) {
        const {
          data: failedJob,
          error: failedLookupError,
        } = await privileged
          .from("export_jobs")
          .select("status")
          .eq("id", job.id)
          .maybeSingle();

        if (
          !failedLookupError &&
          failedJob?.status === "FAILED"
        ) {
          await privileged.storage
            .from(STORAGE_BUCKET)
            .remove([storagePath]);
        }
      }
    }

    throw error;
  }
}