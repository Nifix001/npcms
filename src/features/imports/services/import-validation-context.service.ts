
import "server-only";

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
  importValidationContextSchema,
} from "../schemas/import-validation.schema";

import {
  getTemplateReferenceData,
} from "./template-reference.service";

import type {
  ImportValidationContext,
} from "../types/import-validation.types";

function assertRegistrationWindow(
  edition: {
    isCurrent: boolean;

    status: string;

    registrationOpensAt:
      string | null;

    registrationClosesAt:
      string | null;
  }
): void {
  if (!edition.isCurrent) {
    throw new BulkManagementError(
      "Only the current championship edition supports bulk registration.",
      "CONFLICT"
    );
  }

  if (
    edition.status !==
    "REGISTRATION_OPEN"
  ) {
    throw new BulkManagementError(
      "Registration is not currently open for this championship edition.",
      "CONFLICT"
    );
  }

  const now = Date.now();

  if (edition.registrationOpensAt) {
    const opensAt = Date.parse(
      edition.registrationOpensAt
    );

    if (!Number.isFinite(opensAt)) {
      throw new BulkManagementError(
        "The championship registration schedule is invalid.",
        "INTERNAL_ERROR"
      );
    }

    if (now < opensAt) {
      throw new BulkManagementError(
        "The championship registration period has not started.",
        "CONFLICT"
      );
    }
  }

  if (edition.registrationClosesAt) {
    const closesAt = Date.parse(
      edition.registrationClosesAt
    );

    if (!Number.isFinite(closesAt)) {
      throw new BulkManagementError(
        "The championship registration schedule is invalid.",
        "INTERNAL_ERROR"
      );
    }

    if (now >= closesAt) {
      throw new BulkManagementError(
        "The championship registration period has ended.",
        "CONFLICT"
      );
    }
  }
}

export async function getImportValidationContext(
  input: unknown
): Promise<ImportValidationContext> {
  const {
    stateId,
    editionId,
  } = importValidationContextSchema.parse(
    input
  );

  const admin =
    await authorizeStateAction(
      PERMISSIONS.IMPORTS_CREATE,
      stateId
    );

  const reference =
    await getTemplateReferenceData({
      stateId,
      editionId,
    });

  if (
    reference.state.id !== stateId ||
    reference.edition.id !== editionId
  ) {
    throw new BulkManagementError(
      "The registration context could not be resolved.",
      "CONFLICT"
    );
  }

  assertRegistrationWindow(
    reference.edition
  );

  return {
    adminId: admin.id,

    stateId,

    editionId,

    reference,

    validatedAt:
      new Date().toISOString(),
  };
}
