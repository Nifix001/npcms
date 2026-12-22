import {
  IMPORT_PARSER_LIMITS,
  ISO_DATE_PATTERN,
} from "../constants/import-parser.constants";

import {
  ImportParserError,
} from "./import-parser-error";

export function isBlankImportValue(
  value: unknown
): boolean {
  return (
    value === null ||
    value === undefined ||
    (
      typeof value === "string" &&
      value.trim() === ""
    )
  );
}

export function normalizeImportText(
  value: unknown
): string {
  if (isBlankImportValue(value)) {
    return "";
  }

  if (typeof value !== "string") {
    throw new ImportParserError(
      "INVALID_VALUE",
      "Expected a text value."
    );
  }

  const normalized = value
    .normalize("NFC")
    .trim();

  if (
    normalized.length >
    IMPORT_PARSER_LIMITS
      .MAX_CELL_TEXT_LENGTH
  ) {
    throw new ImportParserError(
      "CELL_LIMIT_EXCEEDED",
      "The cell contains too much text."
    );
  }

  if (
    /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/
      .test(normalized)
  ) {
    throw new ImportParserError(
      "INVALID_VALUE",
      "The cell contains unsupported control characters."
    );
  }

  return normalized;
}

export function normalizeOptionalText(
  value: unknown
): string | null {
  const normalized =
    normalizeImportText(value);

  return normalized || null;
}

export function normalizeImportCode(
  value: unknown
): string {
  return normalizeImportText(
    value
  ).toUpperCase();
}

export function normalizeParticipantReference(
  value: unknown
): string {
  return normalizeImportCode(value);
}

export function normalizeImportNumber(
  value: unknown
): number | null {
  if (isBlankImportValue(value)) {
    return null;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new ImportParserError(
        "INVALID_NUMBER",
        "Expected a finite number."
      );
    }

    return value;
  }

  if (typeof value !== "string") {
    throw new ImportParserError(
      "INVALID_NUMBER",
      "Expected a numeric value."
    );
  }

  const normalized = value.trim();

  const validNumber =
    /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/
      .test(normalized);

  if (!validNumber) {
    throw new ImportParserError(
      "INVALID_NUMBER",
      "Enter a valid numeric value."
    );
  }

  const result = Number(normalized);

  if (!Number.isFinite(result)) {
    throw new ImportParserError(
      "INVALID_NUMBER",
      "The numeric value is outside the supported range."
    );
  }

  return result;
}

export function normalizeImportInteger(
  value: unknown
): number | null {
  const result =
    normalizeImportNumber(value);

  if (result === null) {
    return null;
  }

  if (!Number.isSafeInteger(result)) {
    throw new ImportParserError(
      "INVALID_NUMBER",
      "Expected a whole number."
    );
  }

  return result;
}

export function normalizeImportBoolean(
  value: unknown
): boolean | null {
  if (isBlankImportValue(value)) {
    return null;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
  }

  if (typeof value === "string") {
    const normalized = value
      .trim()
      .toUpperCase();

    if (
      ["TRUE", "YES", "1"]
        .includes(normalized)
    ) {
      return true;
    }

    if (
      ["FALSE", "NO", "0"]
        .includes(normalized)
    ) {
      return false;
    }
  }

  throw new ImportParserError(
    "INVALID_BOOLEAN",
    "Enter TRUE or FALSE."
  );
}

export function normalizeImportDate(
  value: unknown
): string | null {
  if (isBlankImportValue(value)) {
    return null;
  }

  if (value instanceof Date) {
    if (
      Number.isNaN(value.getTime())
    ) {
      throw new ImportParserError(
        "INVALID_DATE",
        "Invalid calendar date."
      );
    }

    const normalized =
      value.toISOString().slice(0, 10);

    if (!ISO_DATE_PATTERN.test(normalized)) {
      throw new ImportParserError(
        "INVALID_DATE",
        "Date is outside the supported format."
      );
    }

    return normalized;
  }

  if (typeof value !== "string") {
    throw new ImportParserError(
      "INVALID_DATE",
      "Enter a date using YYYY-MM-DD."
    );
  }

  const normalized = value.trim();

  if (
    !ISO_DATE_PATTERN.test(normalized)
  ) {
    throw new ImportParserError(
      "INVALID_DATE",
      "Enter a date using YYYY-MM-DD."
    );
  }

  const date = new Date(
    `${normalized}T00:00:00.000Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !==
      normalized
  ) {
    throw new ImportParserError(
      "INVALID_DATE",
      "Invalid calendar date."
    );
  }

  return normalized;
}

export function normalizeImportEmail(
  value: unknown
): string | null {
  return normalizeOptionalText(value);
}

export function normalizeImportIdentifier(
  value: unknown
): string | null {
  if (isBlankImportValue(value)) {
    return null;
  }

  if (typeof value !== "string") {
    throw new ImportParserError(
      "INVALID_VALUE",
      "This identifier must be stored as text to preserve leading zeros."
    );
  }

  return normalizeOptionalText(value);
}

export function normalizeImportPhone(
  value: unknown
): string | null {
  return normalizeImportIdentifier(value);
}

export function normalizeImportNin(
  value: unknown
): string | null {
  const normalized =
    normalizeImportIdentifier(value);

  if (normalized === null) {
    return null;
  }

  if (!/^\d{11}$/.test(normalized)) {
    throw new ImportParserError(
      "INVALID_VALUE",
      "NIN must contain exactly 11 digits."
    );
  }

  return normalized;
}