import "server-only";

import { timingSafeEqual } from "node:crypto";

import { createClient } from "@/lib/supabase/server";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import type {
  Json,
} from "@/types/database.types";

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
  BULK_REGISTRATION_LIMITS,
} from "../constants/bulk-registration.constants";

import {
  bulkRegistrationRequestSchema,
  bulkRegistrationResultSchema,
} from "../schemas/bulk-registration.schema";

import type {
  BulkRegistrationDatabaseRow,
  BulkRegistrationResult,
} from "../types/bulk-registration.types";

import {
  createImportValidationFingerprint,
} from "../utils/import-validation-fingerprint";

import {
  buildRegistrationPayload,
} from "../utils/build-registration-payload";

import {
  buildPersistedValidationRows,
} from "../utils/build-validation-row";

import {
  getImportValidationContext,
} from "./import-validation-context.service";

import {
  resolveImportReferences,
} from "./import-reference-resolver.service";

import {
  validateResolvedImportParticipants,
} from "./import-participant-validator.service";

import {
  validateImportDuplicates,
} from "./import-duplicate-validator.service";

function fingerprintsMatch(
  expected: string,
  actual: string
): boolean {
  if (
    !/^[a-f0-9]{64}$/.test(expected) ||
    !/^[a-f0-9]{64}$/.test(actual)
  ) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(actual, "hex")
  );
}

function parseRegistrationRequest(
  serializedInput: unknown
) {
  if (
    typeof serializedInput !== "string" ||
    Buffer.byteLength(
      JSON.stringify(serializedInput),
      "utf8"
    ) > BULK_REGISTRATION_LIMITS.MAX_REQUEST_BYTES
  ) {
    throw new BulkManagementError(
      "The registration request is invalid or too large.",
      "VALIDATION_ERROR"
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(serializedInput);
  } catch {
    throw new BulkManagementError(
      "Invalid registration request.",
      "VALIDATION_ERROR"
    );
  }

  return bulkRegistrationRequestSchema.parse(parsed);
}

export async function executeBulkRegistration(
  serializedInput: unknown
): Promise<BulkRegistrationResult> {
  // Authenticate before processing submitted records.

  await authorizeAction(
    PERMISSIONS.IMPORTS_CREATE
  );

  const request =
    parseRegistrationRequest(serializedInput);

  const {
    jobId,
    input,
  } = request;

  const {
    fileName,
    registration,
  } = input;

  const {
    stateId,
    editionId,
    participants,
  } = registration;

  const admin = await authorizeStateAction(
    PERMISSIONS.IMPORTS_CREATE,
    stateId
  );

  await authorizeStateAction(
    PERMISSIONS.PARTICIPANTS_CREATE,
    stateId
  );

  const supabase = await createClient();

  // Read the import job using the administrator's
  // authenticated session and existing RLS policies.

  const {
    data: job,
    error: jobError,
  } = await supabase
    .from("import_jobs")
    .select("*")
    .eq("id", jobId)
    .eq("state_id", stateId)
    .eq("edition_id", editionId)
    .eq("created_by", admin.id)
    .maybeSingle();

  if (jobError) {
    handleDatabaseError(jobError);
  }

  if (!job) {
    throw new BulkManagementError(
      "The requested import job is unavailable.",
      "NOT_FOUND"
    );
  }

  if (
    job.file_name !== fileName ||
    job.total_rows !== participants.length ||
    !job.validation_run_id ||
    !job.validation_input_hash ||
    !job.validation_completed_at
  ) {
    throw new BulkManagementError(
      "The import validation session is inconsistent.",
      "CONFLICT"
    );
  }

  // Recalculate the same fingerprint used during
  // Phase 3.7.5 validation.

  const inputHash =
    createImportValidationFingerprint({
      actorId: admin.id,
      fileName,
      registration,
    });

  if (
    !fingerprintsMatch(
      job.validation_input_hash,
      inputHash
    )
  ) {
    throw new BulkManagementError(
      "The registration data has changed since validation. Validate the spreadsheet again.",
      "CONFLICT"
    );
  }

  const validationRunId =
    job.validation_run_id;

  // The privileged client is created only after
  // session authorization and job ownership checks.

  async function submitRegistration(
    rows: BulkRegistrationDatabaseRow[]
  ): Promise<BulkRegistrationResult> {
    const privileged =
      createPrivilegedClient();

    const payload: Json = rows.map((row) => ({
      rowNumber: row.rowNumber,

      participantRef: row.participantRef,

      passportFilename: row.passportFilename,

      schoolId: row.schoolId,

      personal: row.personal,

      sports: row.sports,
    }));

    const {
      data,
      error,
    } = await privileged.rpc(
      "execute_bulk_participant_registration",
      {
        p_actor_id: admin.id,

        p_job_id: jobId,

        p_validation_run_id: validationRunId,

        p_input_hash: inputHash,

        p_rows: payload,
      }
    );

    if (error) {
      handleDatabaseError(error);
    }

    const result =
      bulkRegistrationResultSchema.safeParse(data);

    if (
      !result.success ||
      result.data.jobId !== jobId
    ) {
      throw new BulkManagementError(
        "Registration results could not be confirmed. Check the import history before retrying.",
        "INTERNAL_ERROR"
      );
    }

    return result.data;
  }

  // Idempotent retry: return the existing result
  // if this job has already been executed.

  const isFinalized =
    job.started_at !== null &&
    (
      job.status === "COMPLETED" ||
      job.status === "PARTIALLY_COMPLETED" ||
      job.status === "FAILED"
    );

  if (isFinalized) {
    return submitRegistration([]);
  }

  if (job.status !== "READY") {
    throw new BulkManagementError(
      "This import job is not ready for registration.",
      "CONFLICT"
    );
  }

  // Retrieve the rows that were eligible during
  // the original validation.

  const {
    data: readyRows,
    error: readyRowsError,
  } = await supabase
    .from("import_job_rows")
    .select(
      "row_number, participant_reference, participant_id"
    )
    .eq("import_job_id", jobId)
    .eq("state_id", stateId)
    .eq("edition_id", editionId)
    .eq("status", "VALID")
    .eq("requires_manual_review", false)
    .order("row_number", {
      ascending: true,
    })
    .limit(
      BULK_REGISTRATION_LIMITS
        .MAX_PARTICIPANTS_PER_TRANSACTION + 1
    );

  if (readyRowsError) {
    handleDatabaseError(readyRowsError);
  }

  if (!readyRows || readyRows.length === 0) {
    throw new BulkManagementError(
      "There are no eligible participants to register.",
      "VALIDATION_ERROR"
    );
  }

  if (
    readyRows.length >
    BULK_REGISTRATION_LIMITS
      .MAX_PARTICIPANTS_PER_TRANSACTION
  ) {
    throw new BulkManagementError(
      "This import exceeds the registration transaction limit of 100 eligible participants. Split the spreadsheet into smaller batches and validate again.",
      "VALIDATION_ERROR"
    );
  }

  if (
    readyRows.some(
      (row) =>
        row.participant_id !== null ||
        !row.participant_reference
    )
  ) {
    throw new BulkManagementError(
      "The import job contains inconsistent participant mappings.",
      "CONFLICT"
    );
  }

  const readyRowsByNumber = new Map(
    readyRows.map((row) => [
      row.row_number,
      row,
    ])
  );

  // Reload current schools, sports, events,
  // permissions and championship registration status.

  const context =
    await getImportValidationContext({
      stateId,
      editionId,
    });

  if (context.adminId !== admin.id) {
    throw new BulkManagementError(
      "The administrator session has changed.",
      "FORBIDDEN"
    );
  }

  // Resolve references against current database data.

  const resolved =
    resolveImportReferences(
      participants,
      context
    );

  // Independently validate all submitted participants.

  const validated =
    validateResolvedImportParticipants(
      resolved.participants
    );

  // Recheck spreadsheet duplicates and existing
  // participant records in Supabase.

  const duplicateResult =
    await validateImportDuplicates(
      resolved.participants,
      validated,
      context
    );

  const persistedRows =
    buildPersistedValidationRows(
      duplicateResult.participants
    );

  const registrationRows:
    BulkRegistrationDatabaseRow[] = [];

  duplicateResult.participants.forEach(
    (participant, index) => {
      const freshRow =
        persistedRows[index];

      const originalRow =
        readyRowsByNumber.get(
          freshRow.rowNumber
        );

      // Never automatically register a participant
      // who was ineligible in the original validation.

      if (!originalRow) {
        return;
      }

      if (
        originalRow.participant_reference !==
        freshRow.participantRef
      ) {
        throw new BulkManagementError(
          "The participant reference has changed.",
          "CONFLICT"
        );
      }

      // A participant may have become ineligible
      // since the original validation.

      if (
        freshRow.status !== "VALID" ||
        freshRow.requiresManualReview ||
        !participant.registrationData
      ) {
        return;
      }

      const payload =
        buildRegistrationPayload(
          participant
        );

      if (
        payload.p_state_id !== stateId ||
        payload.p_edition_id !== editionId
      ) {
        throw new BulkManagementError(
          "Participant registration scope mismatch.",
          "CONFLICT"
        );
      }

      registrationRows.push({
        rowNumber: freshRow.rowNumber,

        participantRef:
          participant.participantRef,

        passportFilename:
          freshRow.passportFilename,

        schoolId:
          payload.p_school_id,

        personal:
          payload.p_personal,

        sports:
          payload.p_sports,
      });
    }
  );

  // The database function locks the job, checks its
  // validation session again, registers participants
  // and finalizes the job in one transaction.

  return submitRegistration(
    registrationRows
  );
}