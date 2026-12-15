
import "server-only";

import { ZodError } from "zod";

import {
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import type {
  BulkActionResult,
  BulkActionErrorCode,
} from "../types/bulk-management.types";

export class BulkManagementError extends Error {
  constructor(
    message: string,
    public readonly code: BulkActionErrorCode
  ) {
    super(message);
    this.name = "BulkManagementError";
  }
}

export function handleDatabaseError(
  error: { code?: string; message?: string }
): never {
  switch (error.code) {
    case "42501":
      throw new BulkManagementError(
        "You cannot access or modify this job.",
        "FORBIDDEN"
      );

    case "22023":
    case "22P02":
      throw new BulkManagementError(
        "Invalid bulk management request.",
        "VALIDATION_ERROR"
      );

    case "23505":
      throw new BulkManagementError(
        "A conflicting record already exists.",
        "CONFLICT"
      );

    case "23503":
      throw new BulkManagementError(
        "A related record is unavailable.",
        "CONFLICT"
      );

    case "55000":
      throw new BulkManagementError(
        "This operation is not permitted in the current job or championship status.",
        "CONFLICT"
      );

    case "PGRST116":
      throw new BulkManagementError(
        "The requested job is unavailable.",
        "NOT_FOUND"
      );

    default:
      console.error("Bulk management database error", {
        code: error.code ?? "UNKNOWN",
      });

      throw new BulkManagementError(
        "Unable to complete the operation. Please try again.",
        "INTERNAL_ERROR"
      );
  }
}

export function handleBulkActionError<T>(
  error: unknown
): BulkActionResult<T> {
  if (error instanceof AuthorizationError) {
    return {
      success: false,
      error: error.message,
      code:
        error.status === 401
          ? "UNAUTHENTICATED"
          : "FORBIDDEN",
    };
  }

  if (error instanceof ZodError) {
    return {
      success: false,
      error:
        error.issues[0]?.message ??
        "Invalid request.",
      code: "VALIDATION_ERROR",
    };
  }

  if (error instanceof BulkManagementError) {
    return {
      success: false,
      error: error.message,
      code: error.code,
    };
  }

  console.error("Unexpected bulk management error", {
    name:
      error instanceof Error
        ? error.name
        : "UnknownError",
  });

  return {
    success: false,
    error: "An unexpected error occurred.",
    code: "INTERNAL_ERROR",
  };
}
