
import "server-only";

import {
  createHmac,
} from "node:crypto";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

function canonicalize(
  value: unknown
): unknown {

  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "number") {

    if (!Number.isFinite(value)) {
      throw new BulkManagementError(
        "Invalid numeric validation input.",

        "VALIDATION_ERROR"
      );
    }

    return value;
  }

  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (
    typeof value === "object" &&
    value !== null
  ) {

    const prototype =
      Object.getPrototypeOf(value);

    if (
      prototype !== Object.prototype &&
      prototype !== null
    ) {
      throw new BulkManagementError(
        "Unsupported validation input.",

        "VALIDATION_ERROR"
      );
    }

    const record =
      value as Record<string, unknown>;

    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [
          key,

          canonicalize(record[key]),
        ])
    );
  }

  throw new BulkManagementError(
    "Unsupported validation input.",

    "VALIDATION_ERROR"
  );
}

export function createImportValidationFingerprint(
  input: unknown
): string {

  const secret =
    process.env.NPCMS_IMPORT_VALIDATION_SECRET;

  if (
    !secret ||
    !/^[a-fA-F0-9]{64}$/.test(secret)
  ) {
    throw new BulkManagementError(
      "Import validation configuration is unavailable.",

      "INTERNAL_ERROR"
    );
  }

  const canonicalInput =
    JSON.stringify(
      canonicalize(input)
    );

  return createHmac(
    "sha256",

    Buffer.from(secret, "hex")
  )
    .update(
      "npcms-import-validation:v1:"
    )
    .update(canonicalInput)
    .digest("hex");
}
