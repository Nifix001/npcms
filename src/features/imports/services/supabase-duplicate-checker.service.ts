
import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  IMPORT_VALIDATION_LIMITS,
} from "../constants/import-validation.constants";

import type {
  DatabaseDuplicateChecker,
} from "./database-duplicate-validator.service";

export const checkSupabaseParticipantDuplicates:
  DatabaseDuplicateChecker = async ({
    stateId,
    editionId,
    candidates,
  }) => {

    await authorizeStateAction(
      PERMISSIONS.IMPORTS_CREATE,
      stateId
    );

    if (
      candidates.length === 0 ||
      candidates.length >
        IMPORT_VALIDATION_LIMITS
          .DATABASE_QUERY_BATCH_SIZE
    ) {
      throw new BulkManagementError(
        "Invalid duplicate validation batch.",

        "VALIDATION_ERROR"
      );
    }

    const supabase =
      await createClient();

    // Send only fields required by the database.
    // Spreadsheet references and row numbers are
    // not needed for the protected lookup.

    const payload = candidates.map(
      (candidate) => ({
        candidateId:
          candidate.candidateId,

        schoolId:
          candidate.schoolId,

        admissionNumber:
          candidate.admissionNumber,

        surname:
          candidate.surname,

        firstName:
          candidate.firstName,

        dateOfBirth:
          candidate.dateOfBirth,

        nin:
          candidate.nin,
      })
    );

    const { data, error } =
      await supabase.rpc(
        "check_bulk_participant_duplicates",
        {
          p_state_id: stateId,

          p_edition_id: editionId,

          p_candidates: payload,
        }
      );

    if (error) {
      // Never log the candidate payload,
      // database error details or identity values.

      console.error(
        "Bulk duplicate validation failed.",
        {
          code: error.code,
        }
      );

      switch (error.code) {
        case "42501":
          throw new BulkManagementError(
            "You are not authorized to validate these registrations.",

            "FORBIDDEN"
          );

        case "22023":
        case "22P02":
        case "22007":
        case "22008":
          throw new BulkManagementError(
            "The duplicate validation request contains invalid information.",

            "VALIDATION_ERROR"
          );

        case "55000":
          throw new BulkManagementError(
            "Database duplicate validation is currently unavailable.",

            "CONFLICT"
          );

        default:
          throw new BulkManagementError(
            "Unable to complete database duplicate validation.",

            "INTERNAL_ERROR"
          );
      }
    }

    if (!Array.isArray(data)) {
      throw new BulkManagementError(
        "The duplicate validation response is invalid.",

        "INTERNAL_ERROR"
      );
    }

    return data;
  };
