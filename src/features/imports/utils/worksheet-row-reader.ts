
import type ExcelJS from "exceljs";

import type {
  ImportSourceLocation,
} from "../types/import-parser.types";

import type {
  ValidatedWorksheetHeaders,
} from "../services/workbook-structure-validator";

import {
  ImportIssueCollector,
  ImportParserError,
} from "./import-parser-error";

import {
  readSafeExcelCell,
} from "./excel-cell-reader";

import type {
  SafeExcelCellValue,
} from "./excel-cell-reader";

import {
  isBlankImportValue,
} from "./normalize-import-values";

interface ReadFieldOptions<T> {
  required?: boolean;
  fallback: T;
}

export class WorksheetRowReader {
  private invalid = false;

  constructor(
    private readonly sheet: ExcelJS.Worksheet,

    private readonly rowNumber: number,

    private readonly headers:
      ValidatedWorksheetHeaders,

    private readonly issues:
      ImportIssueCollector
  ) {}

  getSource(
    column?: string
  ): ImportSourceLocation {
    return {
      worksheet: this.sheet.name,
      rowNumber: this.rowNumber,
      column,
    };
  }

  hasErrors(): boolean {
    return this.invalid;
  }

  private readColumn<T>(
    columnNumber: number,
    normalize: (
      value: SafeExcelCellValue
    ) => T,
    options: ReadFieldOptions<T>
  ): T {
    const cell = this.sheet
      .getRow(this.rowNumber)
      .getCell(columnNumber);

    const source = this.getSource(
      cell.address
    );

    try {
      const raw = readSafeExcelCell(
        this.sheet,
        cell
      );

      if (
        options.required &&
        isBlankImportValue(raw)
      ) {
        throw new ImportParserError(
          "REQUIRED_FIELD",
          "This field is required.",
          source
        );
      }

      const value = normalize(raw);

      if (
        options.required &&
        isBlankImportValue(value)
      ) {
        throw new ImportParserError(
          "REQUIRED_FIELD",
          "This field is required.",
          source
        );
      }

      return value;
    } catch (error) {
      this.invalid = true;

      if (
        error instanceof ImportParserError
      ) {
        this.issues.addError(
          error.code,
          error.message,
          source
        );
      } else {
        this.issues.addError(
          "INVALID_VALUE",
          "The cell contains an invalid value.",
          source
        );
      }

      return options.fallback;
    }
  }

  read<T>(
    header: string,

    normalize: (
      value: SafeExcelCellValue
    ) => T,

    options: ReadFieldOptions<T>
  ): T {
    const columnNumber =
      this.headers.columns.get(header);

    if (columnNumber === undefined) {
      this.invalid = true;

      this.issues.addError(
        "MISSING_HEADER",
        `Required column is missing: ${header}.`,
        this.getSource(header)
      );

      return options.fallback;
    }

    return this.readColumn(
      columnNumber,
      normalize,
      options
    );
  }

  readAttribute<T>(
    key: string,

    normalize: (
      value: SafeExcelCellValue
    ) => T,

    fallback: T
  ): T {
    const columnNumber =
      this.headers.attributeColumns.get(
        key
      );

    if (columnNumber === undefined) {
      return fallback;
    }

    return this.readColumn(
      columnNumber,
      normalize,
      {
        required: false,
        fallback,
      }
    );
  }
}
