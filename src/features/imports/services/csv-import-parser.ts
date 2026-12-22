import Papa from "papaparse";

import type ExcelJS from "exceljs";

import {
  CSV_REQUIRED_HEADERS,
  CSV_PARTICIPANT_HEADERS,
  CSV_IMPORT_LIMITS,
  CSV_SOURCE_NAME,
} from "../constants/csv-import-columns";

import {
  IMPORT_PARSER_LIMITS,
  IMPORT_TEMPLATE_VERSION,
  ATTRIBUTE_HEADER_PREFIX,
} from "../constants/import-parser.constants";

import {
  SPORT_ENTRY_TEMPLATE_COLUMNS,
} from "../constants/registration-template-columns";

import {
  importAttributeKeySchema,
  importParsingContextSchema,
} from "../schemas/import-parser.schema";

import type {
  ImportParserOptions,
} from "../types/import-parser.types";

import {
  ImportIssueCollector,
  ImportParserError,
} from "../utils/import-parser-error";

import {
  assertImportNotAborted,
} from "../utils/import-file-validation";

import {
  normalizeParticipantReference,
} from "../utils/normalize-import-values";

import {
  parseParticipantWorksheet,
} from "./participant-worksheet-parser";

import type {
  ParticipantWorksheetParseResult,
} from "./participant-worksheet-parser";

import {
  parseSportEntryWorksheet,
} from "./sport-entry-worksheet-parser";

import type {
  SportEntryWorksheetParseResult,
} from "./sport-entry-worksheet-parser";

import type {
  ValidatedWorkbookStructure,
  ValidatedWorksheetHeaders,
} from "./workbook-structure-validator";

export interface CsvImportParseResult {
  metadata:
    ValidatedWorkbookStructure["metadata"];

  participants:
    ParticipantWorksheetParseResult;

  sportEntries:
    SportEntryWorksheetParseResult;

  totalCsvRows: number;
}

interface CsvHeaderStructure {
  columns: Map<string, number>;

  attributeColumns: Map<string, number>;
}

function validateCsvHeaders(
  rawHeaders: string[]
): CsvHeaderStructure {
  if (
    rawHeaders.length >
    IMPORT_PARSER_LIMITS.MAX_COLUMNS_PER_SHEET
  ) {
    throw new ImportParserError(
      "COLUMN_LIMIT_EXCEEDED",
      "The CSV contains too many columns."
    );
  }

  const columns =
    new Map<string, number>();

  const attributeColumns =
    new Map<string, number>();

  const seen =
    new Set<string>();

  const expected =
    new Set(CSV_REQUIRED_HEADERS);

  rawHeaders.forEach(
    (rawHeader, index) => {
      const header =
        rawHeader.trim();

      if (!header) {
        throw new ImportParserError(
          "MISSING_HEADER",
          "The CSV contains an empty column header."
        );
      }

      const matchingKey =
        header.toLowerCase();

      if (seen.has(matchingKey)) {
        throw new ImportParserError(
          "DUPLICATE_HEADER",
          "The CSV contains duplicate column headers."
        );
      }

      seen.add(matchingKey);

      if (expected.has(header)) {
        columns.set(header, index);
        return;
      }

      if (
        header.startsWith(
          ATTRIBUTE_HEADER_PREFIX
        )
      ) {
        const key = header.slice(
          ATTRIBUTE_HEADER_PREFIX.length
        );

        const result =
          importAttributeKeySchema.safeParse(
            key
          );

        if (!result.success) {
          throw new ImportParserError(
            "UNSUPPORTED_ATTRIBUTE",
            "The CSV contains an invalid sport attribute header."
          );
        }

        attributeColumns.set(
          result.data,
          index
        );

        return;
      }

      throw new ImportParserError(
        "UNEXPECTED_HEADER",
        "The CSV contains an unsupported column header."
      );
    }
  );

  for (
    const header of CSV_REQUIRED_HEADERS
  ) {
    if (!columns.has(header)) {
      throw new ImportParserError(
        "MISSING_HEADER",
        `Required CSV column is missing: ${header}.`
      );
    }
  }

  return {
    columns,
    attributeColumns,
  };
}

function getCsvValue(
  row: string[],
  headers: CsvHeaderStructure,
  header: string
): string {
  const index =
    headers.columns.get(header);

  if (index === undefined) {
    return "";
  }

  return row[index] ?? "";
}

function createWorksheetHeaders(
  baseHeaders: string[],
  attributeKeys: string[] = []
): ValidatedWorksheetHeaders {
  const columns =
    new Map<string, number>();

  const attributeColumns =
    new Map<string, number>();

  baseHeaders.forEach(
    (header, index) => {
      columns.set(
        header,
        index + 1
      );
    }
  );

  attributeKeys.forEach(
    (key, index) => {
      attributeColumns.set(
        key,
        baseHeaders.length +
          index +
          1
      );
    }
  );

  return {
    columns,
    attributeColumns,
  };
}

function getParticipantSignature(
  row: string[],
  headers: CsvHeaderStructure
): string {
  return JSON.stringify(
    CSV_PARTICIPANT_HEADERS.map(
      (header) => {
        const value = getCsvValue(
          row,
          headers,
          header
        )
          .trim()
          .normalize("NFC");

        if (
          header ===
            "Participant Reference" ||
          header === "Gender" ||
          header === "Shirt Size" ||
          header === "Passport Filename"
        ) {
          return value.toUpperCase();
        }

        return value;
      }
    )
  );
}

function writeWorksheetRow(
  sheet: ExcelJS.Worksheet,
  rowNumber: number,
  values: string[]
): void {
  const row =
    sheet.getRow(rowNumber);

  values.forEach(
    (value, index) => {
      if (value.trim() !== "") {
        row.getCell(
          index + 1
        ).value = value;
      }
    }
  );
}

export async function parseCsvImport(
  text: string,

  issues: ImportIssueCollector,

  options: ImportParserOptions
): Promise<CsvImportParseResult> {
  assertImportNotAborted(
    options.signal
  );

  const contextResult =
    importParsingContextSchema.safeParse(
      options.context
    );

  if (!contextResult.success) {
    throw new ImportParserError(
      "INVALID_METADATA",
      "The selected registration context is invalid."
    );
  }

  const context =
    contextResult.data;

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 0,

    total: 2,

    message:
      "Checking CSV registration structure...",
  });

  const result = Papa.parse<string[]>(
    text,
    {
      delimiter:
        CSV_IMPORT_LIMITS.DELIMITER,

      header: false,

      dynamicTyping: false,

      skipEmptyLines: false,

      preview:
        CSV_IMPORT_LIMITS.MAX_ROWS + 2,
    }
  );

  if (result.errors.length > 0) {
    throw new ImportParserError(
      "INVALID_FILE",
      "The CSV contains malformed records or invalid quoting."
    );
  }

  if (result.data.length === 0) {
    throw new ImportParserError(
      "EMPTY_FILE",
      "The CSV contains no registration data."
    );
  }

  const [rawHeaders, ...rawRows] =
    result.data;

  if (
    result.meta.truncated ||
    rawRows.length >
      CSV_IMPORT_LIMITS.MAX_ROWS + 1
  ) {
    throw new ImportParserError(
      "ROW_LIMIT_EXCEEDED",
      "The CSV exceeds the supported registration row limit."
    );
  }

  const headers =
    validateCsvHeaders(rawHeaders);

  const ExcelJS =
    (await import("exceljs")).default;

  const workbook =
    new ExcelJS.Workbook();

  const participantsSheet =
    workbook.addWorksheet(
      "CSV Participants"
    );

  const sportEntriesSheet =
    workbook.addWorksheet(
      "CSV Sport Entries"
    );

  const participantHeaders =
    createWorksheetHeaders(
      CSV_PARTICIPANT_HEADERS
    );

  const sportBaseHeaders =
    SPORT_ENTRY_TEMPLATE_COLUMNS.map(
      (column) => column.header
    );

  const attributeKeys =
    Array.from(
      headers.attributeColumns.keys()
    );

  const sportEntryHeaders =
    createWorksheetHeaders(
      sportBaseHeaders,
      attributeKeys
    );

  const participantRowNumbers:
    number[] = [];

  const sportEntryRowNumbers:
    number[] = [];

  const participantReferences =
    new Map<
      string,
      {
        signature: string;
        firstRow: number;
      }
    >();

  let populatedRows = 0;

  for (
    let index = 0;
    index < rawRows.length;
    index++
  ) {
    assertImportNotAborted(
      options.signal
    );

    const row = rawRows[index];

    // Logical CSV record number,
    // including the header.
    const rowNumber = index + 2;

    if (
      row.every(
        (value) => !value.trim()
      )
    ) {
      continue;
    }

    populatedRows++;

    if (
      populatedRows >
      CSV_IMPORT_LIMITS.MAX_ROWS
    ) {
      throw new ImportParserError(
        "ROW_LIMIT_EXCEEDED",
        "The CSV contains too many registration rows."
      );
    }

    if (
      row.length !== rawHeaders.length
    ) {
      throw new ImportParserError(
        "INVALID_FILE",
        "A CSV record has an incorrect number of columns.",
        {
          worksheet: CSV_SOURCE_NAME,
          rowNumber,
        }
      );
    }

    if (
      row.some(
        (value) =>
          value.length >
          IMPORT_PARSER_LIMITS
            .MAX_CELL_TEXT_LENGTH
      )
    ) {
      throw new ImportParserError(
        "CELL_LIMIT_EXCEEDED",
        "A CSV record contains an excessively long value.",
        {
          worksheet: CSV_SOURCE_NAME,
          rowNumber,
        }
      );
    }

    const rawReference =
      getCsvValue(
        row,
        headers,
        "Participant Reference"
      );

    const reference =
      normalizeParticipantReference(
        rawReference
      );

    const signature =
      getParticipantSignature(
        row,
        headers
      );

    const previous = reference
      ? participantReferences.get(
          reference
        )
      : undefined;

    if (!previous) {
      if (
        participantRowNumbers.length >=
        IMPORT_PARSER_LIMITS.MAX_PARTICIPANTS
      ) {
        throw new ImportParserError(
          "ROW_LIMIT_EXCEEDED",
          "The CSV contains too many participants."
        );
      }

      const values =
        CSV_PARTICIPANT_HEADERS.map(
          (header) =>
            getCsvValue(
              row,
              headers,
              header
            )
        );

      writeWorksheetRow(
        participantsSheet,
        rowNumber,
        values
      );

      participantRowNumbers.push(
        rowNumber
      );

      if (reference) {
        participantReferences.set(
          reference,
          {
            signature,
            firstRow: rowNumber,
          }
        );
      }
    } else if (
      previous.signature !== signature
    ) {
      issues.addError(
        "INVALID_VALUE",

        "Repeated participant information is inconsistent across CSV records.",

        {
          worksheet: CSV_SOURCE_NAME,
          rowNumber,
        },

        reference
      );

      issues.addError(
        "INVALID_VALUE",

        "This participant has conflicting registration information in another CSV record.",

        {
          worksheet: CSV_SOURCE_NAME,
          rowNumber: previous.firstRow,
        },

        reference
      );
    }

    const sportValues =
      sportBaseHeaders.map(
        (header) =>
          getCsvValue(
            row,
            headers,
            header
          )
      );

    const attributeValues =
      attributeKeys.map(
        (key) => {
          const columnIndex =
            headers.attributeColumns.get(
              key
            );

          return columnIndex === undefined
            ? ""
            : row[columnIndex] ?? "";
        }
      );

    writeWorksheetRow(
      sportEntriesSheet,
      rowNumber,
      [
        ...sportValues,
        ...attributeValues,
      ]
    );

    sportEntryRowNumbers.push(
      rowNumber
    );
  }

  if (populatedRows === 0) {
    throw new ImportParserError(
      "EMPTY_FILE",
      "The CSV contains no participant records."
    );
  }

  const metadata:
    ValidatedWorkbookStructure["metadata"] =
    {
      templateVersion:
        IMPORT_TEMPLATE_VERSION,

      stateId: context.stateId,

      stateCode: context.stateCode,

      editionId: context.editionId,

      editionYear: context.editionYear,

      generatedAt: null,
    };

  const structure:
    ValidatedWorkbookStructure =
    {
      metadata,

      participantsSheet,

      sportEntriesSheet,

      participantHeaders,

      sportEntryHeaders,

      participantRowNumbers,

      sportEntryRowNumbers,
    };

  options.onProgress?.({
    stage: "VALIDATING_STRUCTURE",

    processed: 2,

    total: 2,

    message:
      "CSV registration structure validated.",
  });

  const participants =
    parseParticipantWorksheet(
      structure,
      issues,
      options
    );

  const sportEntries =
    parseSportEntryWorksheet(
      structure,
      issues,
      options
    );

  return {
    metadata,

    participants,

    sportEntries,

    totalCsvRows: populatedRows,
  };
}
