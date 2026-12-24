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
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  secureExportDownloadSchema,
} from "../schemas/secure-export.schema";

import type {
  SecureExportDownload,
} from "../types/secure-export.types";

const STORAGE_BUCKET =
  "generated-exports";

const SIGNED_URL_EXPIRY_SECONDS =
  300;

export async function getSecureExportDownload(
  input: unknown
): Promise<SecureExportDownload> {
  const { jobId } =
    secureExportDownloadSchema.parse(
      input
    );

  const admin =
    await authorizeAction(
      PERMISSIONS.EXPORTS_VIEW
    );

  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const supabase =
    await createClient();

  const {
    data: job,
    error,
  } = await supabase
    .from("export_jobs")
    .select("*")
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

  if (job.state_id) {
    await authorizeStateAction(
      PERMISSIONS.EXPORTS_VIEW,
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

  // Recheck report-specific permissions.
  if (
    job.report_type === "VERIFICATION" ||
    (
      job.report_type === "PARTICIPANTS" &&
      job.file_format === "PDF"
    )
  ) {
    await authorizeAction(
      PERMISSIONS.VERIFICATION_VIEW
    );
  }

  if (
    job.report_type === "BIOMETRIC_COMPLIANCE" ||
    job.report_type === "VERIFICATION" ||
    job.report_type === "DOCUMENT_COMPLIANCE" ||
    (
      job.report_type === "PARTICIPANTS" &&
      job.file_format === "PDF"
    )
  ) {
    await authorizeAction(
      PERMISSIONS.BIOMETRICS_VIEW
    );
  }

  if (
    job.report_type === "VERIFICATION" ||
    job.report_type === "DOCUMENT_COMPLIANCE" ||
    (
      job.report_type === "PARTICIPANTS" &&
      job.file_format === "PDF"
    )
  ) {
    await authorizeAction(
      PERMISSIONS.DOCUMENTS_VIEW
    );
  }

  if (
    job.status !== "COMPLETED" ||
    !job.storage_path ||
    !job.file_name ||
    !job.expires_at ||
    job.storage_deleted_at
  ) {
    throw new BulkManagementError(
      "This export is unavailable for download.",
      "CONFLICT"
    );
  }

  const remainingSeconds =
    Math.floor(
      (
        new Date(job.expires_at).getTime() -
        Date.now()
      ) / 1000
    );

  if (remainingSeconds <= 0) {
    throw new BulkManagementError(
      "This export has expired. Generate a new report.",
      "CONFLICT"
    );
  }

  const expectedPath =
    `${admin.id}/${job.id}/report.${
      job.file_format.toLowerCase()
    }`;

  if (
    job.storage_path !== expectedPath
  ) {
    throw new BulkManagementError(
      "Invalid export storage reference.",
      "INTERNAL_ERROR"
    );
  }

  const privileged =
    createPrivilegedClient();

  const expiresIn = Math.min(
    remainingSeconds,
    SIGNED_URL_EXPIRY_SECONDS
  );

  const {
    data: signedUrl,
    error: signingError,
  } = await privileged.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(
      job.storage_path,
      expiresIn,
      {
        download: job.file_name,
      }
    );

  if (
    signingError ||
    !signedUrl?.signedUrl
  ) {
    throw new BulkManagementError(
      "Unable to prepare secure download.",
      "INTERNAL_ERROR"
    );
  }

  const {
    error: auditError,
  } = await privileged.rpc(
    "record_export_download",
    {
      p_job_id: job.id,

      p_actor_id: admin.id,
    }
  );

  if (auditError) {
    handleDatabaseError(auditError);
  }

  return {
    url: signedUrl.signedUrl,

    fileName: job.file_name,

    expiresIn,
  };
}