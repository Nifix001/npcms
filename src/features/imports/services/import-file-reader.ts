
import type ExcelJS from "exceljs";

import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import type {
  ImportFileMetadata,
  ImportParserOptions,
} from "../types/import-parser.types";

import {
  ImportParserError,
} from "../utils/import-parser-error";

import {
  validateImportFile,
  assertImportNotAborted,
} from "../utils/import-file-validation";

import {
  validateXlsxArchive,
} from "../utils/xlsx-archive-validation";

import type {
  XlsxArchiveSummary,
} from "../utils/xlsx-archive-validation";

export interface ReadExcelImportFile {
  type: "XLSX";

  file: ImportFileMetadata;

  workbook: ExcelJS.Workbook;

  archive: XlsxArchiveSummary;
}

export interface ReadCsvImportFile {
  type: "CSV";

  file: ImportFileMetadata;

  text: string;
}

export type ReadImportFileResult =
  | ReadExcelImportFile
  | ReadCsvImportFile;

function decodeCsvBuffer(
  buffer: ArrayBuffer
): string {
  let text: string;

  try {
    text = new TextDecoder(
      "utf-8",
      { fatal: true }
    ).decode(buffer);
  } catch {
    throw new ImportParserError(
      "INVALID_FILE",
      "The CSV file must use UTF-8 encoding."
    );
  }

  text = text.replace(/^\uFEFF/, "");

  if (!text.trim()) {
    throw new ImportParserError(
      "EMPTY_FILE",
      "The CSV file contains no registration data."
    );
  }

  if (
    /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/
      .test(text)
  ) {
    throw new ImportParserError(
      "INVALID_FILE",
      "The CSV file contains unsupported characters or binary data."
    );
  }

  return text;
}

export async function readImportFile(
  file: File,
  options: ImportParserOptions
): Promise<ReadImportFileResult> {
  const metadata =
    validateImportFile(file);

  assertImportNotAborted(
    options.signal
  );

  options.onProgress?.({
    stage: "READING_FILE",

    processed: 0,

    total: 3,

    message:
      "Reading the registration file...",
  });

  const buffer =
    await file.arrayBuffer();

  assertImportNotAborted(
    options.signal
  );

  options.onProgress?.({
    stage: "READING_FILE",

    processed: 1,

    total: 3,

    message:
      "Checking file contents...",
  });

  if (metadata.fileType === "CSV") {
    const text =
      decodeCsvBuffer(buffer);

    options.onProgress?.({
      stage: "READING_FILE",

      processed: 3,

      total: 3,

      message:
        "CSV file read successfully.",
    });

    return {
      type: "CSV",

      file: metadata,

      text,
    };
  }

  const archive =
    await validateXlsxArchive(
      buffer,
      options.signal
    );

  assertImportNotAborted(
    options.signal
  );

  options.onProgress?.({
    stage: "READING_FILE",

    processed: 2,

    total: 3,

    message:
      "Opening the Excel workbook...",
  });

  const ExcelJS =
    (await import("exceljs")).default;

  const workbook =
    new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new ImportParserError(
      "INVALID_FILE",
      "The Excel workbook could not be opened. Save it as a valid XLSX file and try again."
    );
  }

  assertImportNotAborted(
    options.signal
  );

  if (
    workbook.worksheets.length >
    IMPORT_PARSER_LIMITS.MAX_WORKSHEETS
  ) {
    throw new ImportParserError(
      "UNEXPECTED_WORKSHEET",
      "The workbook contains more worksheets than the supported registration template."
    );
  }

  options.onProgress?.({
    stage: "READING_FILE",

    processed: 3,

    total: 3,

    message:
      "Excel workbook read successfully.",
  });

  return {
    type: "XLSX",

    file: metadata,

    workbook,

    archive,
  };
}
