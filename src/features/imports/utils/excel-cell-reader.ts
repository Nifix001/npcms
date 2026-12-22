import type ExcelJS from "exceljs";

import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import type {
  ImportSourceLocation,
} from "../types/import-parser.types";

import {
  ImportParserError,
} from "./import-parser-error";

export type SafeExcelCellValue =
  | string
  | number
  | boolean
  | Date
  | null;

export function getExcelCellSource(
  sheet: ExcelJS.Worksheet,
  cell: ExcelJS.Cell
): ImportSourceLocation {
  return {
    worksheet: sheet.name,

    rowNumber: Number(cell.row),

    column: cell.address,
  };
}

function validateCellText(
  value: string,
  source: ImportSourceLocation
): string {
  if (
    value.length >
    IMPORT_PARSER_LIMITS.MAX_CELL_TEXT_LENGTH
  ) {
    throw new ImportParserError(
      "CELL_LIMIT_EXCEEDED",
      "The cell contains too much text.",
      source
    );
  }

  return value;
}

export function readSafeExcelCell(
  sheet: ExcelJS.Worksheet,
  cell: ExcelJS.Cell
): SafeExcelCellValue {
  const source =
    getExcelCellSource(sheet, cell);

  const value = cell.value;

  if (
    value === null ||
    value === undefined
  ) {
    return null;
  }

  if (cell.isMerged) {
    throw new ImportParserError(
      "UNSAFE_CELL",
      "Merged cells are not supported in registration data.",
      source
    );
  }

  if (typeof value === "string") {
    return validateCellText(
      value,
      source
    );
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new ImportParserError(
        "INVALID_NUMBER",
        "The cell contains an invalid number.",
        source
      );
    }

    return value;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (value instanceof Date) {
    if (
      Number.isNaN(value.getTime())
    ) {
      throw new ImportParserError(
        "INVALID_DATE",
        "The cell contains an invalid date.",
        source
      );
    }

    return value;
  }

  if (typeof value === "object") {
    if (
      "formula" in value ||
      "sharedFormula" in value
    ) {
      throw new ImportParserError(
        "UNSAFE_CELL",
        "Formula cells are not supported. Replace the formula with its actual value.",
        source
      );
    }

    if ("hyperlink" in value) {
      throw new ImportParserError(
        "UNSAFE_CELL",
        "Hyperlink cells are not supported in registration data.",
        source
      );
    }

    if ("error" in value) {
      throw new ImportParserError(
        "INVALID_VALUE",
        "The cell contains an Excel error.",
        source
      );
    }

    if ("richText" in value) {
      const text = value.richText
        .map((part) => part.text)
        .join("");

      return validateCellText(
        text,
        source
      );
    }
  }

  throw new ImportParserError(
    "UNSAFE_CELL",
    "The cell contains an unsupported Excel value.",
    source
  );
}

export function readExcelHeader(
  sheet: ExcelJS.Worksheet,
  cell: ExcelJS.Cell
): string {
  const value =
    readSafeExcelCell(sheet, cell);

  if (value === null) {
    return "";
  }

  if (typeof value !== "string") {
    throw new ImportParserError(
      "INVALID_VALUE",
      "Spreadsheet column headers must be text.",
      getExcelCellSource(sheet, cell)
    );
  }

  return value.trim();
}

export function isPopulatedExcelCell(
  cell: ExcelJS.Cell
): boolean {
  const value = cell.value;

  if (
    value === null ||
    value === undefined
  ) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  return true;
}

export function isPopulatedExcelRow(
  row: ExcelJS.Row
): boolean {
  let populated = false;

  row.eachCell((cell) => {
    if (isPopulatedExcelCell(cell)) {
      populated = true;
    }
  });

  return populated;
}
