
import type ExcelJS from "exceljs";

import {
  TEMPLATE_SHEETS,
  PARTICIPANT_TEMPLATE_COLUMNS,
  SPORT_ENTRY_TEMPLATE_COLUMNS,
} from "../constants/registration-template-columns";

import {
  IMPORT_TEMPLATE_VERSION,
  IMPORT_PARSER_LIMITS,
  ATTRIBUTE_HEADER_PREFIX,
} from "../constants/import-parser.constants";

import {
  importParsingContextSchema,
  importWorkbookMetadataSchema,
  importAttributeKeySchema,
} from "../schemas/import-parser.schema";

import type {
  ImportWorkbookMetadata,
  ImportParserOptions,
} from "../types/import-parser.types";

import {
  ImportParserError,
} from "../utils/import-parser-error";

import {
  readSafeExcelCell,
  readExcelHeader,
  isPopulatedExcelRow,
} from "../utils/excel-cell-reader";

import {
  assertImportNotAborted,
} from "../utils/import-file-validation";

export interface ValidatedWorksheetHeaders {
  columns: Map<string, number>;

  attributeColumns: Map<string, number>;
}

export interface ValidatedWorkbookStructure {
  metadata: ImportWorkbookMetadata;

  participantsSheet: ExcelJS.Worksheet;

  sportEntriesSheet: ExcelJS.Worksheet;

  participantHeaders:
  ValidatedWorksheetHeaders;

  sportEntryHeaders:
  ValidatedWorksheetHeaders;

  participantRowNumbers: number[];

  sportEntryRowNumbers: number[];
}

const REQUIRED_WORKSHEETS =
  Object.values(TEMPLATE_SHEETS);

const METADATA_KEYS = [
  "Template Version",
  "State ID",
  "State Code",
  "Edition ID",
  "Year",
  "Generated At",
] as const;

function requireWorksheet(
  workbook: ExcelJS.Workbook,
  name: string
): ExcelJS.Worksheet {
  const sheet =
    workbook.getWorksheet(name);

  if (!sheet) {
    throw new ImportParserError(
      "MISSING_WORKSHEET",
      `Required worksheet is missing: ${name}.`
    );
  }

  return sheet;
}

function validateWorksheetNames(
  workbook: ExcelJS.Workbook
): void {
  const allowedNames =
    new Set<string>(
      REQUIRED_WORKSHEETS
    );

  for (const name of REQUIRED_WORKSHEETS) {
    requireWorksheet(
      workbook,
      name
    );
  }

  for (const sheet of workbook.worksheets) {
    if (!allowedNames.has(sheet.name)) {
      throw new ImportParserError(
        "UNEXPECTED_WORKSHEET",
        "The workbook contains an unsupported worksheet."
      );
    }
  }
}

function extractWorkbookMetadata(
  workbook: ExcelJS.Workbook
): ImportWorkbookMetadata {
  const sheet = requireWorksheet(
    workbook,
    TEMPLATE_SHEETS.INSTRUCTIONS
  );

  const metadata =
    new Map<string, unknown>();

  const allowedKeys =
    new Set<string>(METADATA_KEYS);

  // The generated template places metadata
  // immediately below its title.
  // Merged title cells are intentionally skipped.
  for (
    let rowNumber = 3;
    rowNumber <= Math.min(sheet.rowCount, 30);
    rowNumber++
  ) {
    const row = sheet.getRow(rowNumber);

    if (
      row.getCell(1).isMerged ||
      row.getCell(2).isMerged
    ) {
      continue;
    }

    const key = readSafeExcelCell(
      sheet,
      row.getCell(1)
    );

    if (
      typeof key !== "string" ||
      !allowedKeys.has(key.trim())
    ) {
      continue;
    }

    const normalizedKey = key.trim();

    if (metadata.has(normalizedKey)) {
      throw new ImportParserError(
        "INVALID_METADATA",
        "The workbook contains duplicate metadata fields."
      );
    }

    const value = readSafeExcelCell(
      sheet,
      row.getCell(2)
    );

    metadata.set(
      normalizedKey,
      value
    );
  }

  const version = metadata.get(
    "Template Version"
  );

  if (
    String(version ?? "").trim() !==
    IMPORT_TEMPLATE_VERSION
  ) {
    throw new ImportParserError(
      "UNSUPPORTED_TEMPLATE_VERSION",
      "This workbook does not use registration template version 2.0. Download the latest template."
    );
  }

  const rawYear = metadata.get("Year");

  const year =
    typeof rawYear === "number"
      ? rawYear
      : typeof rawYear === "string" &&
        /^\d{4}$/.test(rawYear.trim())
        ? Number(rawYear.trim())
        : NaN;

  const generatedAt =
    metadata.get("Generated At");

  const result =
    importWorkbookMetadataSchema.safeParse({
      templateVersion:
        IMPORT_TEMPLATE_VERSION,

      stateId:
        metadata.get("State ID"),

      stateCode:
        metadata.get("State Code"),

      editionId:
        metadata.get("Edition ID"),

      editionYear: year,

      generatedAt:
        generatedAt instanceof Date
          ? generatedAt.toISOString()
          : generatedAt ?? null,
    });

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_METADATA",
      "The workbook metadata is missing or invalid. Download a new registration template."
    );
  }

  return result.data;
}

function validateWorkbookScope(
  metadata: ImportWorkbookMetadata,
  options: ImportParserOptions
): void {
  const result =
    importParsingContextSchema.safeParse(
      options.context
    );

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_METADATA",
      "The selected registration state or championship edition is invalid."
    );
  }

  const context = result.data;

  if (
    metadata.stateId.toLowerCase() !==
    context.stateId.toLowerCase() ||
    metadata.stateCode.toUpperCase() !==
    context.stateCode.toUpperCase()
  ) {
    throw new ImportParserError(
      "STATE_MISMATCH",
      "This workbook belongs to a different registration state."
    );
  }

  if (
    metadata.editionId.toLowerCase() !==
    context.editionId.toLowerCase() ||
    metadata.editionYear !==
    context.editionYear
  ) {
    throw new ImportParserError(
      "EDITION_MISMATCH",
      "This workbook belongs to a different championship edition."
    );
  }
}

function validateWorksheetHeaders(
  sheet: ExcelJS.Worksheet,
  expectedHeaders: string[],
  allowAttributes: boolean
): ValidatedWorksheetHeaders {
  if (
    sheet.columnCount >
    IMPORT_PARSER_LIMITS.MAX_COLUMNS_PER_SHEET
  ) {
    throw new ImportParserError(
      "COLUMN_LIMIT_EXCEEDED",
      "A registration worksheet contains too many columns.",
      {
        worksheet: sheet.name,
        rowNumber: 1,
      }
    );
  }

  const columns =
    new Map<string, number>();

  const attributeColumns =
    new Map<string, number>();

  const expected =
    new Set(expectedHeaders);

  const seenHeaders =
    new Set<string>();

  const headerRow = sheet.getRow(1);

  for (
    let columnNumber = 1;
    columnNumber <= headerRow.cellCount;
    columnNumber++
  ) {
    const header = readExcelHeader(
      sheet,
      headerRow.getCell(columnNumber)
    );

    if (!header) continue;

    const matchingHeader =
      header.toLowerCase();

    if (
      seenHeaders.has(matchingHeader)
    ) {
      throw new ImportParserError(
        "DUPLICATE_HEADER",
        "The worksheet contains a duplicate column header.",
        {
          worksheet: sheet.name,
          rowNumber: 1,
          column: headerRow
            .getCell(columnNumber)
            .address,
        }
      );
    }

    seenHeaders.add(matchingHeader);

    if (expected.has(header)) {
      columns.set(
        header,
        columnNumber
      );

      continue;
    }

    if (
      allowAttributes &&
      header.startsWith(
        ATTRIBUTE_HEADER_PREFIX
      )
    ) {
      const attributeKey = header.slice(
        ATTRIBUTE_HEADER_PREFIX.length
      );

      const result =
        importAttributeKeySchema.safeParse(
          attributeKey
        );

      if (!result.success) {
        throw new ImportParserError(
          "UNSUPPORTED_ATTRIBUTE",
          "The worksheet contains an invalid sport attribute header.",
          {
            worksheet: sheet.name,
            rowNumber: 1,
          }
        );
      }

      attributeColumns.set(
        result.data,
        columnNumber
      );

      continue;
    }

    throw new ImportParserError(
      "UNEXPECTED_HEADER",
      "The worksheet contains an unsupported column header.",
      {
        worksheet: sheet.name,
        rowNumber: 1,
        column: headerRow
          .getCell(columnNumber)
          .address,
      }
    );
  }

  for (const header of expectedHeaders) {
    if (!columns.has(header)) {
      throw new ImportParserError(
        "MISSING_HEADER",
        `Required column is missing: ${header}.`,
        {
          worksheet: sheet.name,
          rowNumber: 1,
        }
      );
    }
  }

  return {
    columns,
    attributeColumns,
  };
}

function collectPopulatedRows(
  sheet: ExcelJS.Worksheet,
  headers: ValidatedWorksheetHeaders,
  maximumRows: number,
  signal?: AbortSignal
): number[] {
  const rowNumbers: number[] = [];

  const allowedColumns = new Set([
    ...headers.columns.values(),

    ...headers.attributeColumns.values(),
  ]);

  sheet.eachRow(
    (row, rowNumber) => {
      assertImportNotAborted(signal);

      if (rowNumber === 1) return;

      if (!isPopulatedExcelRow(row)) {
        return;
      }

      if (
        rowNumbers.length >= maximumRows
      ) {
        throw new ImportParserError(
          "ROW_LIMIT_EXCEEDED",
          `The worksheet exceeds the maximum of ${maximumRows} populated registration rows.`,
          {
            worksheet: sheet.name,
            rowNumber,
          }
        );
      }

      row.eachCell((cell, columnNumber) => {
        const value = cell.value;

        if (
          value === null ||
          value === undefined ||
          (
            typeof value === "string" &&
            !value.trim()
          )
        ) {
          return;
        }

        if (
          !allowedColumns.has(columnNumber)
        ) {
          throw new ImportParserError(
            "UNEXPECTED_HEADER",

            "Registration data exists in a column without a supported header.",

            {
              worksheet: sheet.name,
              rowNumber,
              column: cell.address,
            }
          );
        }
      });

      rowNumbers.push(rowNumber);
    }
  );

  return rowNumbers;
}

export function validateWorkbookStructure(
  workbook: ExcelJS.Workbook,
  options: ImportParserOptions
): ValidatedWorkbookStructure {
  assertImportNotAborted(
    options.signal
  );

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 0,

    total: 4,

    message:
      "Checking registration worksheets...",
  });

  validateWorksheetNames(workbook);

  const metadata =
    extractWorkbookMetadata(workbook);

  validateWorkbookScope(
    metadata,
    options
  );

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 1,

    total: 4,

    message:
      "Checking participant worksheet headers...",
  });

  const participantsSheet =
    requireWorksheet(
      workbook,
      TEMPLATE_SHEETS.PARTICIPANTS
    );

  const sportEntriesSheet =
    requireWorksheet(
      workbook,
      TEMPLATE_SHEETS.SPORT_ENTRIES
    );

  const participantHeaders =
    validateWorksheetHeaders(
      participantsSheet,

      PARTICIPANT_TEMPLATE_COLUMNS.map(
        (column) => column.header
      ),

      false
    );

  const sportEntryHeaders =
    validateWorksheetHeaders(
      sportEntriesSheet,

      SPORT_ENTRY_TEMPLATE_COLUMNS.map(
        (column) => column.header
      ),

      true
    );

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 2,

    total: 4,

    message:
      "Checking participant registration rows...",
  });

  const participantRowNumbers =
    collectPopulatedRows(
      participantsSheet,

      participantHeaders,

      IMPORT_PARSER_LIMITS.MAX_PARTICIPANTS,

      options.signal
    );

  if (participantRowNumbers.length === 0) {
    throw new ImportParserError(
      "EMPTY_FILE",
      "The Participants worksheet contains no registration records."
    );
  }

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 3,

    total: 4,

    message:
      "Checking sport entry rows...",
  });

  const sportEntryRowNumbers =
    collectPopulatedRows(
      sportEntriesSheet,

      sportEntryHeaders,

      IMPORT_PARSER_LIMITS.MAX_SPORT_ENTRIES,

      options.signal
    );

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 4,

    total: 4,

    message:
      "Workbook structure validated successfully.",
  });

  return {
    metadata,

    participantsSheet,

    sportEntriesSheet,

    participantHeaders,

    sportEntryHeaders,

    participantRowNumbers,

    sportEntryRowNumbers,
  };
}
