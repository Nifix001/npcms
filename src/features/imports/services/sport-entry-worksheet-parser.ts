
import type {
  ParsedSportEntry,
  ImportAttributeValue,
  ImportParserOptions,
} from "../types/import-parser.types";

import type {
  ValidatedWorkbookStructure,
} from "./workbook-structure-validator";

import {
  participantReferenceSchema,
  importSportCodeSchema,
  importEventCodeSchema,
} from "../schemas/import-parser.schema";

import {
  ImportIssueCollector,
  ImportParserError,
} from "../utils/import-parser-error";

import {
  WorksheetRowReader,
} from "../utils/worksheet-row-reader";

import {
  assertImportNotAborted,
} from "../utils/import-file-validation";

import {
  isBlankImportValue,
  normalizeImportText,
  normalizeImportCode,
  normalizeImportDate,
  normalizeParticipantReference,
} from "../utils/normalize-import-values";

export interface SportEntryWorksheetParseResult {
  entries: ParsedSportEntry[];

  totalRows: number;

  invalidRowNumbers: number[];
}

function parseParticipantReference(
  value: unknown
): string {
  const normalized =
    normalizeParticipantReference(value);

  const result =
    participantReferenceSchema.safeParse(
      normalized
    );

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_REFERENCE",
      "Enter a valid participant reference."
    );
  }

  return result.data;
}

function parseSportCode(
  value: unknown
): string {
  const normalized =
    normalizeImportCode(value);

  const result =
    importSportCodeSchema.safeParse(
      normalized
    );

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_REFERENCE",
      "Enter a valid sport code."
    );
  }

  return result.data;
}

function parseEventCode(
  value: unknown
): string | null {
  if (isBlankImportValue(value)) {
    return null;
  }

  const normalized =
    normalizeImportCode(value);

  const result =
    importEventCodeSchema.safeParse(
      normalized
    );

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_REFERENCE",
      "Enter a valid event code."
    );
  }

  return result.data;
}

function parseRawAttribute(
  value: unknown
): ImportAttributeValue {
  if (isBlankImportValue(value)) {
    return null;
  }

  if (typeof value === "string") {
    return normalizeImportText(value);
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new ImportParserError(
        "INVALID_NUMBER",
        "The attribute contains an invalid number."
      );
    }

    return value;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (value instanceof Date) {
    return normalizeImportDate(value);
  }

  throw new ImportParserError(
    "INVALID_VALUE",
    "The sport attribute contains an unsupported value."
  );
}

function parseSportEntryRow(
  structure: ValidatedWorkbookStructure,

  rowNumber: number,

  issues: ImportIssueCollector
): {
  entry: ParsedSportEntry;
  valid: boolean;
} {
  const reader = new WorksheetRowReader(
    structure.sportEntriesSheet,
    rowNumber,
    structure.sportEntryHeaders,
    issues
  );

  const participantRef = reader.read(
    "Participant Reference",
    parseParticipantReference,
    {
      required: true,
      fallback: "",
    }
  );

  const sportCode = reader.read(
    "Sport Code",
    parseSportCode,
    {
      required: true,
      fallback: "",
    }
  );

  const eventCode = reader.read(
    "Event Code",
    parseEventCode,
    {
      fallback: null,
    }
  );

  const attributes: Record<
    string,
    ImportAttributeValue
  > = Object.create(null);

  for (
    const key
    of structure.sportEntryHeaders
      .attributeColumns.keys()
  ) {
    const value = reader.readAttribute(
      key,
      parseRawAttribute,
      null
    );

    if (value !== null) {
      attributes[key] = value;
    }
  }

  return {
    valid: !reader.hasErrors(),

    entry: {
      source: reader.getSource(),

      participantRef,

      sportCode,

      eventCode,

      attributes,
    },
  };
}

function createSportEntryKey(
  entry: ParsedSportEntry
): string {
  return JSON.stringify([
    entry.participantRef,
    entry.sportCode,
    entry.eventCode,
  ]);
}

export function parseSportEntryWorksheet(
  structure: ValidatedWorkbookStructure,

  issues: ImportIssueCollector,

  options: ImportParserOptions
): SportEntryWorksheetParseResult {
  const entries: ParsedSportEntry[] = [];

  const invalidRows =
    new Set<number>();

  const entryRows =
    new Map<string, ParsedSportEntry[]>();

  const total =
    structure.sportEntryRowNumbers.length;

  options.onProgress?.({
    stage: "PARSING_SPORT_ENTRIES",

    processed: 0,

    total,

    message: "Reading sporting entries...",
  });

  for (
    let index = 0;
    index < total;
    index++
  ) {
    assertImportNotAborted(
      options.signal
    );

    const rowNumber =
      structure.sportEntryRowNumbers[
        index
      ];

    const result = parseSportEntryRow(
      structure,
      rowNumber,
      issues
    );

    const entry = result.entry;

    if (!result.valid) {
      invalidRows.add(rowNumber);
    }

    if (result.valid) {
      const key =
        createSportEntryKey(entry);

      const existing =
        entryRows.get(key) ?? [];

      existing.push(entry);

      entryRows.set(key, existing);
    }

    entries.push(entry);

    if (
      (index + 1) % 50 === 0 ||
      index + 1 === total
    ) {
      options.onProgress?.({
        stage: "PARSING_SPORT_ENTRIES",

        processed: index + 1,

        total,

        message:
          `Reading sport entries: ${index + 1} of ${total}`,
      });
    }
  }

  for (const duplicates of entryRows.values()) {
    if (duplicates.length < 2) {
      continue;
    }

    for (const entry of duplicates) {
      invalidRows.add(
        entry.source.rowNumber
      );

      issues.addError(
        "DUPLICATE_SPORT_ENTRY",

        "This participant has a duplicate entry for the same sport and event.",

        entry.source,

        entry.participantRef
      );
    }
  }

  return {
    entries,

    totalRows: total,

    invalidRowNumbers:
      Array.from(invalidRows).sort(
        (a, b) => a - b
      ),
  };
}
