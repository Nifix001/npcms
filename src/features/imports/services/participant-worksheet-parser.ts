
import type {
  ParsedParticipantRow,
  ImportParserOptions,
} from "../types/import-parser.types";

import type {
  ValidatedWorkbookStructure,
} from "./workbook-structure-validator";

import {
  participantReferenceSchema,
  importSchoolCodeSchema,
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
  normalizeImportText,
  normalizeOptionalText,
  normalizeImportCode,
  normalizeParticipantReference,
  normalizeImportDate,
  normalizeImportNumber,
  normalizeImportInteger,
  normalizeImportIdentifier,
  normalizeImportEmail,
  normalizeImportPhone,
  normalizeImportNin,
} from "../utils/normalize-import-values";

import {
  validatePassportFilename,
} from "../utils/passport-filename";

export interface ParticipantWorksheetParseResult {
  participants: ParsedParticipantRow[];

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
      "Participant reference must contain only letters, numbers, underscores or hyphens."
    );
  }

  return result.data;
}

function parseSchoolCode(
  value: unknown
): string {
  const normalized =
    normalizeImportText(value);

  const result =
    importSchoolCodeSchema.safeParse(
      normalized
    );

  if (!result.success) {
    throw new ImportParserError(
      "INVALID_REFERENCE",
      "Enter a valid school code."
    );
  }

  return result.data;
}

function parsePassportFilename(
  value: unknown
): string | null {
  const result =
    validatePassportFilename(value);

  if (!result.valid) {
    throw new ImportParserError(
      "INVALID_PASSPORT_FILENAME",
      result.error
    );
  }

  return result.filename;
}

function parseParticipantRow(
  structure: ValidatedWorkbookStructure,

  rowNumber: number,

  issues: ImportIssueCollector
): {
  participant: ParsedParticipantRow;
  valid: boolean;
} {
  const reader = new WorksheetRowReader(
    structure.participantsSheet,
    rowNumber,
    structure.participantHeaders,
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

  const schoolCode = reader.read(
    "School Code",
    parseSchoolCode,
    {
      required: true,
      fallback: "",
    }
  );

  const passportFilename = reader.read(
    "Passport Filename",
    parsePassportFilename,
    {
      fallback: null,
    }
  );

  const personal = {
    surname: reader.read(
      "Surname",
      normalizeImportText,
      {
        required: true,
        fallback: "",
      }
    ),

    firstName: reader.read(
      "First Name",
      normalizeImportText,
      {
        required: true,
        fallback: "",
      }
    ),

    otherNames: reader.read(
      "Other Names",
      normalizeOptionalText,
      {
        fallback: null,
      }
    ),

    nickname: reader.read(
      "Nickname",
      normalizeOptionalText,
      {
        fallback: null,
      }
    ),

    dateOfBirth: reader.read(
      "Date of Birth",

      (value) =>
        normalizeImportDate(value) ?? "",

      {
        required: true,
        fallback: "",
      }
    ),

    gender: reader.read(
      "Gender",
      normalizeImportCode,
      {
        required: true,
        fallback: "",
      }
    ),

    nationality: reader.read(
      "Nationality",
      normalizeImportText,
      {
        required: true,
        fallback: "",
      }
    ),

    placeOfBirth: reader.read(
      "Place of Birth",
      normalizeImportText,
      {
        required: true,
        fallback: "",
      }
    ),

    nin: reader.read(
      "NIN",
      normalizeImportNin,
      {
        fallback: null,
      }
    ),

    email: reader.read(
      "Email",
      normalizeImportEmail,
      {
        fallback: null,
      }
    ),

    phone: reader.read(
      "Phone",
      normalizeImportPhone,
      {
        fallback: null,
      }
    ),

    admissionNumber: reader.read(
      "Admission Number",

      (value) =>
        normalizeImportIdentifier(value) ??
        "",

      {
        required: true,
        fallback: "",
      }
    ),

    yearAdmitted: reader.read(
      "Year Admitted",
      normalizeImportInteger,
      {
        required: true,
        fallback: null,
      }
    ),

    hobbies: reader.read(
      "Hobbies",
      normalizeOptionalText,
      {
        fallback: null,
      }
    ),
  };

  const measurements = {
    height: reader.read(
      "Height (cm)",
      normalizeImportNumber,
      {
        required: true,
        fallback: null,
      }
    ),

    weight: reader.read(
      "Weight (kg)",
      normalizeImportNumber,
      {
        required: true,
        fallback: null,
      }
    ),

    shoeSize: reader.read(
      "Shoe Size",
      normalizeOptionalText,
      {
        required: true,
        fallback: null,
      }
    ),

    shirtSize: reader.read(
      "Shirt Size",

      (value) =>
        normalizeImportCode(value) || null,

      {
        fallback: null,
      }
    ),
  };

  return {
    valid: !reader.hasErrors(),

    participant: {
      source: reader.getSource(),

      participantRef,

      schoolCode,

      personal,

      measurements,

      passportFilename,

      passportMatchingKey:
        passportFilename
          ?.normalize("NFC")
          .toLowerCase() ?? null,
    },
  };
}

export function parseParticipantWorksheet(
  structure: ValidatedWorkbookStructure,

  issues: ImportIssueCollector,

  options: ImportParserOptions
): ParticipantWorksheetParseResult {
  const participants:
    ParsedParticipantRow[] = [];

  const invalidRows =
    new Set<number>();

  const referenceRows =
    new Map<string, number[]>();

  const total =
    structure.participantRowNumbers.length;

  options.onProgress?.({
    stage: "PARSING_PARTICIPANTS",
    processed: 0,
    total,
    message: "Reading participant records...",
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
      structure.participantRowNumbers[
        index
      ];

    const result = parseParticipantRow(
      structure,
      rowNumber,
      issues
    );

    const participant =
      result.participant;

    if (!result.valid) {
      invalidRows.add(rowNumber);
    }

    if (participant.participantRef) {
      const rows = referenceRows.get(
        participant.participantRef
      ) ?? [];

      rows.push(rowNumber);

      referenceRows.set(
        participant.participantRef,
        rows
      );
    }

    // Retain invalid rows for the future
    // import preview and correction workflow.
    participants.push(participant);

    if (
      (index + 1) % 50 === 0 ||
      index + 1 === total
    ) {
      options.onProgress?.({
        stage: "PARSING_PARTICIPANTS",

        processed: index + 1,

        total,

        message:
          `Reading participants: ${index + 1} of ${total}`,
      });
    }
  }

  for (
    const [reference, rows]
    of referenceRows
  ) {
    if (rows.length < 2) continue;

    for (const rowNumber of rows) {
      invalidRows.add(rowNumber);

      issues.addError(
        "DUPLICATE_PARTICIPANT_REFERENCE",

        "This participant reference appears more than once in the Participants worksheet.",

        {
          worksheet:
            structure.participantsSheet.name,

          rowNumber,

          column: "Participant Reference",
        },

        reference
      );
    }
  }

  return {
    participants,

    totalRows: total,

    invalidRowNumbers:
      Array.from(invalidRows).sort(
        (a, b) => a - b
      ),
  };
}
