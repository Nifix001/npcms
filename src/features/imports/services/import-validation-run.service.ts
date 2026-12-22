import "server-only";

import { createClient } from "@/lib/supabase/server";
import { PERMISSIONS } from "@/features/authorization/constants/permissions";
import { authorizeAction, authorizeStateAction } from "@/features/authorization/services/authorization.service";
import { BulkManagementError, handleDatabaseError } from "@/features/bulk-management/utils/bulk-management-error";

import { MAX_PREVIEW_ISSUES_PER_ROW, MAX_PREVIEW_ISSUES_TOTAL, MAX_VALIDATION_REQUEST_BYTES } from "../constants/import-validation-run.constants";
import { importValidationRunSchema, startImportValidationSchema } from "../schemas/import-validation-run.schema";
import type { ImportValidationFailureCode, ImportValidationSession, ImportValidationSummary, PersistedValidationRow } from "../types/import-validation-persistence.types";
import type { ImportValidationRunResult } from "../types/import-validation-run.types";
import { buildPersistedValidationRows } from "../utils/build-validation-row";
import { createImportValidationFingerprint } from "../utils/import-validation-fingerprint";

import { getImportValidationContext } from "./import-validation-context.service";
import { resolveImportReferences } from "./import-reference-resolver.service";
import { validateResolvedImportParticipants } from "./import-participant-validator.service";
import { validateImportDuplicates } from "./import-duplicate-validator.service";
import { persistAllValidationRows, completeImportValidation, failImportValidation } from "./import-validation-persistence.service";

async function startValidation(input: unknown): Promise<ImportValidationSession> {
  const values = startImportValidationSchema.parse(input);
  const admin = await authorizeStateAction(PERMISSIONS.IMPORTS_CREATE, values.stateId);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("create_and_begin_import_validation", {
    p_edition_id: values.editionId,
    p_state_id: values.stateId,
    p_file_name: values.fileName,
    p_total_rows: values.totalRows,
    p_input_hash: values.inputHash,
  });
  if (error) handleDatabaseError(error);
  if (
    !data || data.status !== "VALIDATING" || !data.validation_run_id ||
    data.validation_input_hash !== values.inputHash ||
    data.created_by !== admin.id || data.state_id !== values.stateId ||
    data.edition_id !== values.editionId || data.total_rows !== values.totalRows
  ) {
    throw new BulkManagementError("Unable to initialize import validation.", "INTERNAL_ERROR");
  }
  return {
    jobId: data.id,
    validationRunId: data.validation_run_id,
    inputHash: values.inputHash,
    totalRows: values.totalRows,
  };
}

function summarize(rows: PersistedValidationRow[]): ImportValidationSummary {
  const valid = rows.filter((row) => row.status === "VALID");
  const requiresReview = valid.filter((row) => row.requiresManualReview).length;
  const ready = valid.length - requiresReview;
  return {
    totalParticipants: rows.length,
    validParticipants: valid.length,
    invalidParticipants: rows.filter((row) => row.status === "INVALID").length,
    duplicateParticipants: rows.filter((row) => row.status === "DUPLICATE").length,
    participantsRequiringReview: requiresReview,
    readyParticipants: ready,
    canProceedToRegistration: ready > 0,
  };
}

export async function runImportValidation(serializedInput: unknown): Promise<ImportValidationRunResult> {
  // Authenticate before parsing or resolving database references.
  await authorizeAction(PERMISSIONS.IMPORTS_CREATE);

  if (typeof serializedInput !== "string" || Buffer.byteLength(JSON.stringify(serializedInput), "utf8") > MAX_VALIDATION_REQUEST_BYTES) {
    throw new BulkManagementError("The validation request is too large or invalid. Split large spreadsheets into smaller batches.", "VALIDATION_ERROR");
  }

  let raw: unknown;
  try {
    raw = JSON.parse(serializedInput);
  } catch {
    throw new BulkManagementError("Invalid registration request.", "VALIDATION_ERROR");
  }

  // Never trust parser success, client status, client school/event IDs,
  // or a client-supplied duplicate-check result.
  const { fileName, registration } = importValidationRunSchema.parse(raw);
  const { stateId, editionId, participants } = registration;
  const context = await getImportValidationContext({ stateId, editionId });

  // This fingerprint is a correlation/integrity aid only. The current
  // authenticated persistence RPCs do not constitute a trusted signature.
  const inputHash = createImportValidationFingerprint({
    actorId: context.adminId,
    fileName,
    registration,
  });

  let session: ImportValidationSession | null = null;
  let failureCode: ImportValidationFailureCode = "VALIDATION_FAILED";

  try {
    session = await startValidation({
      stateId,
      editionId,
      fileName,
      totalRows: participants.length,
      inputHash,
    });

    failureCode = "REFERENCE_RESOLUTION_FAILED";
    const resolved = resolveImportReferences(participants, context);

    failureCode = "VALIDATION_FAILED";
    const validated = validateResolvedImportParticipants(resolved.participants);

    failureCode = "DUPLICATE_CHECK_FAILED";
    const duplicateResult = await validateImportDuplicates(resolved.participants, validated, context);

    failureCode = "PERSISTENCE_FAILED";
    const rows = buildPersistedValidationRows(duplicateResult.participants);
    const expected = summarize(rows);

    await persistAllValidationRows(session, rows);
    const { job, summary } = await completeImportValidation({
      jobId: session.jobId,
      validationRunId: session.validationRunId,
    });

    const expectedStatus = expected.canProceedToRegistration ? "READY" : "FAILED";
    if (
      job.id !== session.jobId || job.validation_run_id !== session.validationRunId ||
      job.state_id !== stateId || job.edition_id !== editionId ||
      job.status !== expectedStatus || !job.validation_completed_at ||
      (Object.keys(expected) as (keyof ImportValidationSummary)[]).some(
        (key) => summary[key] !== expected[key]
      )
    ) {
      throw new BulkManagementError("The database validation results are inconsistent. Review the import history before retrying.", "CONFLICT");
    }

    let remainingPreviewIssues = MAX_PREVIEW_ISSUES_TOTAL;
    return {
      jobId: job.id,
      stateId,
      editionId,
      jobStatus: expectedStatus,
      validatedAt: job.validation_completed_at,
      summary,
      rows: duplicateResult.participants.map((participant, index) => {
        const shownIssues = participant.issues.slice(
          0,
          Math.min(MAX_PREVIEW_ISSUES_PER_ROW, remainingPreviewIssues)
        );
        remainingPreviewIssues -= shownIssues.length;

        return {
          rowNumber: rows[index].rowNumber,
          participantRef: participant.participantRef,
          schoolName: participant.schoolName,
          status: rows[index].status,
          requiresManualReview: rows[index].requiresManualReview,
          issueCount: participant.issues.length,
          issues: shownIssues.map(({ code, severity, message, source }) => ({
            code,
            severity,
            message: message.slice(0, 300),
            source: {
              worksheet: source.worksheet,
              rowNumber: source.rowNumber,
              ...(source.column ? { column: source.column.slice(0, 100) } : {}),
            },
          })),
        };
      }),
    };
  } catch (error) {
    if (session) {
      try {
        // Run ID + VALIDATING status are checked inside the RPC. Never
        // revert a completed job or overwrite a newer/cancelled run.
        await failImportValidation({
          jobId: session.jobId,
          validationRunId: session.validationRunId,
          reasonCode: failureCode,
        });
      } catch {
        // A network interruption or concurrent cancellation may prevent
        // cleanup. The job remains visible in the existing job history.
        console.warn("Import validation cleanup could not be confirmed.");
      }
    }
    throw error;
  }
}
