
import type {
  ImportFileMetadata,
  ImportParserOptions,
  ImportParserResult,
  ImportInvalidRows,
  ImportParserIssue,
  NormalizedImportParticipant,
} from "../types/import-parser.types";

import {
  importParsingContextSchema,
} from "../schemas/import-parser.schema";

import {
  ImportIssueCollector,
  ImportParserError,
  normalizeParserError,
} from "../utils/import-parser-error";

import {
  assertImportNotAborted,
} from "../utils/import-file-validation";

import {
  createImportParserSummary,
  canProceedToImportValidation,
} from "../utils/import-parser-summary";

import {
  readImportFile,
} from "./import-file-reader";

import {
  validateWorkbookStructure,
} from "./workbook-structure-validator";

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

import {
  parseCsvImport,
} from "./csv-import-parser";

import {
  linkParticipantsAndSports,
} from "./participant-sport-linker";

import {
  validatePassportMappings,
} from "./passport-mapping-validator";

function collectInvalidRows(
  participantResult:
    ParticipantWorksheetParseResult,

  sportResult:
    SportEntryWorksheetParseResult,

  participants:
    NormalizedImportParticipant[],

  issues: ImportParserIssue[]
): ImportInvalidRows {
  const participantRows = new Set(
    participantResult.invalidRowNumbers
  );

  const sportRows = new Set(
    sportResult.invalidRowNumbers
  );

  const participantReferenceRows =
    new Map<string, number[]>();

  const participantSourceRows =
    new Map<string, number>();

  const sportSourceRows =
    new Map<string, number>();

  for (const participant of participants) {
    const rowNumber =
      participant.source.rowNumber;

    participantSourceRows.set(
      `${participant.source.worksheet}:${rowNumber}`,
      rowNumber
    );

    if (participant.participantRef) {
      const rows =
        participantReferenceRows.get(
          participant.participantRef
        ) ?? [];

      rows.push(rowNumber);

      participantReferenceRows.set(
        participant.participantRef,
        rows
      );
    }
  }

  for (const entry of sportResult.entries) {
    sportSourceRows.set(
      `${entry.source.worksheet}:${entry.source.rowNumber}`,
      entry.source.rowNumber
    );
  }

  for (const issue of issues) {
    if (issue.severity !== "ERROR") {
      continue;
    }

    if (issue.source) {
      const sourceKey =
        `${issue.source.worksheet}:${issue.source.rowNumber}`;

      const participantRow =
        participantSourceRows.get(
          sourceKey
        );

      const sportRow =
        sportSourceRows.get(sourceKey);

      if (participantRow !== undefined) {
        participantRows.add(
          participantRow
        );
      }

      if (sportRow !== undefined) {
        sportRows.add(sportRow);
      }

      if (
        issue.source.worksheet === "CSV"
      ) {
        if (
          participantResult.participants.some(
            (participant) =>
              participant.source.rowNumber ===
              issue.source?.rowNumber
          )
        ) {
          participantRows.add(
            issue.source.rowNumber
          );
        }

        if (
          sportResult.entries.some(
            (entry) =>
              entry.source.rowNumber ===
              issue.source?.rowNumber
          )
        ) {
          sportRows.add(
            issue.source.rowNumber
          );
        }
      }
    }

    if (issue.participantRef) {
      const rows =
        participantReferenceRows.get(
          issue.participantRef
        ) ?? [];

      for (const row of rows) {
        participantRows.add(row);
      }
    }
  }

  // Invalid sporting entries also invalidate
  // their associated participant records.
  for (const entry of sportResult.entries) {
    if (
      !sportRows.has(
        entry.source.rowNumber
      )
    ) {
      continue;
    }

    const rows =
      participantReferenceRows.get(
        entry.participantRef
      ) ?? [];

    for (const row of rows) {
      participantRows.add(row);
    }
  }

  return {
    participants:
      Array.from(participantRows).sort(
        (a, b) => a - b
      ),

    sportEntries:
      Array.from(sportRows).sort(
        (a, b) => a - b
      ),
  };
}

export async function parseRegistrationImport(
  file: File,

  options: ImportParserOptions
): Promise<ImportParserResult> {
  const issues =
    new ImportIssueCollector();

  let fileMetadata:
    ImportFileMetadata | undefined;

  try {
    assertImportNotAborted(
      options.signal
    );

    const context =
      importParsingContextSchema.safeParse(
        options.context
      );

    if (!context.success) {
      throw new ImportParserError(
        "INVALID_METADATA",
        "Select a valid registration state and championship edition."
      );
    }

    const readResult =
      await readImportFile(
        file,
        options
      );

    fileMetadata = readResult.file;

    assertImportNotAborted(
      options.signal
    );

    let metadata;

    let participantResult:
      ParticipantWorksheetParseResult;

    let sportResult:
      SportEntryWorksheetParseResult;

    if (readResult.type === "XLSX") {
      const structure =
        validateWorkbookStructure(
          readResult.workbook,
          options
        );

      metadata = structure.metadata;

      participantResult =
        parseParticipantWorksheet(
          structure,
          issues,
          options
        );

      sportResult =
        parseSportEntryWorksheet(
          structure,
          issues,
          options
        );
    } else {
      const csvResult =
        await parseCsvImport(
          readResult.text,
          issues,
          options
        );

      metadata = csvResult.metadata;

      participantResult =
        csvResult.participants;

      sportResult =
        csvResult.sportEntries;
    }

    assertImportNotAborted(
      options.signal
    );

    const linkingResult =
      linkParticipantsAndSports(
        participantResult.participants,
        sportResult.entries,
        issues,
        options
      );

    const participants =
      linkingResult.participants;

    options.onProgress?.({
      stage: "NORMALIZING_RECORDS",

      processed: 0,

      total: 2,

      message:
        "Checking passport filename mappings...",
    });

    const passportResult =
      validatePassportMappings(
        participants,
        issues
      );

    assertImportNotAborted(
      options.signal
    );

    const invalidRows =
      collectInvalidRows(
        participantResult,
        sportResult,
        participants,
        issues.getAll()
      );

    const summary =
      createImportParserSummary({
        participants,

        participantRows:
          participantResult.totalRows,

        sportEntryRows:
          sportResult.totalRows,

        issues,
      });

    const canProceedToValidation =
      canProceedToImportValidation(
        participants,
        issues
      ) &&
      invalidRows.participants.length === 0 &&
      invalidRows.sportEntries.length === 0;

    const invalidParticipantRows =
      new Set(invalidRows.participants);

    const passportMappings =
      passportResult.mappings.filter(
        (mapping) =>
          !invalidParticipantRows.has(
            mapping.source.rowNumber
          )
      );

    options.onProgress?.({
      stage: "COMPLETED",

      processed: 1,

      total: 1,

      message:
        "Spreadsheet processing completed.",
    });

    return {
      success: true,

      file: fileMetadata,

      metadata,

      participants,

      passportMappings,

      invalidRows,

      issues: issues.getAll(),

      summary,

      canProceedToValidation,
    };
  } catch (error) {
    if (
      options.signal?.aborted ||
      (
        error instanceof DOMException &&
        error.name === "AbortError"
      )
    ) {
      throw new DOMException(
        "Spreadsheet processing was cancelled.",
        "AbortError"
      );
    }

    const issue =
      normalizeParserError(error);

    issues.add(issue);

    return {
      success: false,

      file: fileMetadata,

      issues: issues.getAll(),

      error: issue.message,
    };
  }
}
