
import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import type {
  ImportFileMetadata,
  ImportFileType,
} from "../types/import-parser.types";

import {
  ImportParserError,
} from "./import-parser-error";

export function getImportFileType(
  fileName: string
): ImportFileType {
  const normalized =
    fileName.trim().toLowerCase();

  if (normalized.endsWith(".xlsx")) {
    return "XLSX";
  }

  if (normalized.endsWith(".csv")) {
    return "CSV";
  }

  throw new ImportParserError(
    "UNSUPPORTED_FILE_TYPE",
    "Only XLSX and CSV registration files are supported."
  );
}

export function validateImportFile(
  file: File
): ImportFileMetadata {
  const fileName = file.name.trim();

  if (
    !fileName ||
    fileName.length >
      IMPORT_PARSER_LIMITS.MAX_FILENAME_LENGTH ||
    /[\/\\\x00-\x1F\x7F]/.test(fileName)
  ) {
    throw new ImportParserError(
      "INVALID_FILE",
      "The spreadsheet filename is invalid."
    );
  }

  if (file.size === 0) {
    throw new ImportParserError(
      "EMPTY_FILE",
      "The selected spreadsheet is empty."
    );
  }

  if (
    file.size >
    IMPORT_PARSER_LIMITS.MAX_FILE_SIZE
  ) {
    throw new ImportParserError(
      "FILE_TOO_LARGE",
      "The spreadsheet must not exceed 5 MB."
    );
  }

  const fileType =
    getImportFileType(fileName);

  return {
    fileName,

    fileSize: file.size,

    fileType,

    lastModified: file.lastModified,
  };
}

export function assertImportNotAborted(
  signal?: AbortSignal
): void {
  if (signal?.aborted) {
    throw new DOMException(
      "Spreadsheet processing was cancelled.",
      "AbortError"
    );
  }
}

export function hasXlsxSignature(
  buffer: ArrayBuffer
): boolean {
  const bytes = new Uint8Array(buffer);

  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}
