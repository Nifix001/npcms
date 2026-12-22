
import "server-only";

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
  IMPORT_PERSISTENCE_LIMITS,
} from "../constants/import-validation-persistence.constants";

import {
  beginImportValidationSchema,

  saveImportValidationRowsSchema,

  completeImportValidationSchema,

  failImportValidationSchema,

  importValidationSummarySchema,
} from "../schemas/import-validation-persistence.schema";

import type {
  ImportValidationJob,

  ImportValidationSession,

  ImportValidationSummary,

  PersistedValidationRow,
} from "../types/import-validation-persistence.types";

export async function beginImportValidation(
  input: unknown
): Promise<ImportValidationSession> {

  const values =
    beginImportValidationSchema.parse(
      input
    );

  await authorizeAction(
    PERMISSIONS.IMPORTS_CREATE
  );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "begin_import_validation",
      {
        p_job_id:
          values.jobId,

        p_total_rows:
          values.totalRows,

        p_input_hash:
          values.inputHash,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (
    !data ||
    !data.validation_run_id ||
    !data.validation_input_hash ||
    data.status !== "VALIDATING"
  ) {
    throw new BulkManagementError(
      "Unable to initialize import validation.",

      "INTERNAL_ERROR"
    );
  }

  return {
    jobId: data.id,

    validationRunId:
      data.validation_run_id,

    totalRows:
      data.total_rows,

    inputHash:
      data.validation_input_hash,
  };
}

export async function saveImportValidationRows(
  input: unknown
): Promise<number> {

  const values =
    saveImportValidationRowsSchema.parse(
      input
    );

  await authorizeAction(
    PERMISSIONS.IMPORTS_CREATE
  );

  const supabase =
    await createClient();

  const payload = values.rows.map(
    (row) => ({
      rowNumber: row.rowNumber,

      participantRef:
        row.participantRef,

      passportFilename:
        row.passportFilename,

      status: row.status,

      requiresManualReview:
        row.requiresManualReview,

      issues: row.issues.map(
        (issue) => ({
          code: issue.code,

          severity: issue.severity,
        })
      ),
    })
  );

  const { data, error } =
    await supabase.rpc(
      "save_import_validation_rows",
      {
        p_job_id:
          values.jobId,

        p_validation_run_id:
          values.validationRunId,

        p_rows: payload,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (
    typeof data !== "number" ||
    data !== values.rows.length
  ) {
    throw new BulkManagementError(
      "Validation rows were not saved completely.",

      "INTERNAL_ERROR"
    );
  }

  return data;
}

export async function persistAllValidationRows(
  session: ImportValidationSession,

  rows: PersistedValidationRow[]
): Promise<number> {

  if (
    rows.length !== session.totalRows
  ) {
    throw new BulkManagementError(
      "Validation row count is inconsistent.",

      "INTERNAL_ERROR"
    );
  }

  let savedRows = 0;

  const batchSize =
    IMPORT_PERSISTENCE_LIMITS
      .ROW_BATCH_SIZE;

  for (
    let index = 0;
    index < rows.length;
    index += batchSize
  ) {

    const batch =
      rows.slice(
        index,

        index + batchSize
      );

    const saved =
      await saveImportValidationRows({
        jobId:
          session.jobId,

        validationRunId:
          session.validationRunId,

        rows: batch,
      });

    savedRows += saved;
  }

  if (
    savedRows !== session.totalRows
  ) {
    throw new BulkManagementError(
      "Import validation persistence is incomplete.",

      "INTERNAL_ERROR"
    );
  }

  return savedRows;
}

export async function completeImportValidation(
  input: unknown
): Promise<{
  job: ImportValidationJob;

  summary: ImportValidationSummary;
}> {

  const values =
    completeImportValidationSchema.parse(
      input
    );

  await authorizeAction(
    PERMISSIONS.IMPORTS_CREATE
  );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "complete_import_validation",
      {
        p_job_id:
          values.jobId,

        p_validation_run_id:
          values.validationRunId,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to finalize import validation.",

      "INTERNAL_ERROR"
    );
  }

  const summaryResult =
    importValidationSummarySchema.safeParse(
      data.validation_summary
    );

  if (!summaryResult.success) {
    throw new BulkManagementError(
      "Invalid import validation summary.",

      "INTERNAL_ERROR"
    );
  }

  return {
    job: data,

    summary: summaryResult.data,
  };
}

export async function failImportValidation(
  input: unknown
): Promise<ImportValidationJob> {

  const values =
    failImportValidationSchema.parse(
      input
    );

  await authorizeAction(
    PERMISSIONS.IMPORTS_CREATE
  );

  const supabase =
    await createClient();

  const { data, error } =
    await supabase.rpc(
      "fail_import_validation",
      {
        p_job_id:
          values.jobId,

        p_validation_run_id:
          values.validationRunId,

        p_reason_code:
          values.reasonCode,
      }
    );

  if (error) {
    handleDatabaseError(error);
  }

  if (!data) {
    throw new BulkManagementError(
      "Unable to terminate import validation.",

      "INTERNAL_ERROR"
    );
  }

  return data;
}
