import type {
  SUPPORTED_IMPORT_FILE_TYPES,
  IMPORT_PARSER_STAGES,
  IMPORT_ISSUE_SEVERITIES,
  IMPORT_ISSUE_CODES,
} from "../constants/import-parser.constants";

export type ImportFileType =
  (typeof SUPPORTED_IMPORT_FILE_TYPES)[number];

export type ImportParserStage =
  (typeof IMPORT_PARSER_STAGES)[number];

export type ImportIssueSeverity =
  (typeof IMPORT_ISSUE_SEVERITIES)[number];

export type ImportIssueCode =
  (typeof IMPORT_ISSUE_CODES)[number];

export type ImportAttributeValue =
  | string
  | number
  | boolean
  | null;

export interface ImportSourceLocation {
  worksheet: string;
  rowNumber: number;
  column?: string;
}

export interface ImportParserIssue {
  code: ImportIssueCode;
  severity: ImportIssueSeverity;
  message: string;

  source?: ImportSourceLocation;

  participantRef?: string;
}

export interface ImportFileMetadata {
  fileName: string;
  fileSize: number;
  fileType: ImportFileType;
  lastModified: number;
}

export interface ImportWorkbookMetadata {
  templateVersion: string;

  stateId: string;
  stateCode: string;

  editionId: string;
  editionYear: number;

  generatedAt: string | null;
}

export interface ImportParsingContext {
  stateId: string;
  stateCode: string;

  editionId: string;
  editionYear: number;
}

export interface ImportParserProgress {
  stage: ImportParserStage;

  processed: number;
  total: number;

  message: string;
}

export interface ImportParserOptions {
  context: ImportParsingContext;

  onProgress?: (
    progress: ImportParserProgress
  ) => void;

  signal?: AbortSignal;
}

export interface ParsedParticipantPersonal {
  surname: string;
  firstName: string;

  otherNames: string | null;
  nickname: string | null;

  dateOfBirth: string;

  gender: string;

  nationality: string;
  placeOfBirth: string;

  nin: string | null;

  email: string | null;
  phone: string | null;

  admissionNumber: string;

  yearAdmitted: number | null;

  hobbies: string | null;
}

export interface ParsedParticipantMeasurements {
  height: number | null;
  weight: number | null;

  shoeSize: string | null;
  shirtSize: string | null;
}

export interface ParsedParticipantRow {
  source: ImportSourceLocation;

  participantRef: string;

  schoolCode: string;

  personal: ParsedParticipantPersonal;

  measurements: ParsedParticipantMeasurements;

  passportFilename: string | null;

  passportMatchingKey: string | null;
}

export interface ParsedSportEntry {
  source: ImportSourceLocation;

  participantRef: string;

  sportCode: string;

  eventCode: string | null;

  attributes: Record<
    string,
    ImportAttributeValue
  >;
}

export interface NormalizedImportParticipant
  extends ParsedParticipantRow {
  sports: ParsedSportEntry[];
}

export interface ImportParserSummary {
  participantRows: number;

  sportEntryRows: number;

  linkedParticipants: number;

  participantsWithSports: number;

  participantsWithoutSports: number;

  participantsWithPassportFilename: number;

  errorCount: number;

  warningCount: number;
}

export interface ImportParserSuccess {
  success: true;

  file: ImportFileMetadata;

  metadata: ImportWorkbookMetadata;

  participants:
    NormalizedImportParticipant[];

  passportMappings:
    ImportPassportMapping[];

  invalidRows:
    ImportInvalidRows;

  issues:
    ImportParserIssue[];

  summary:
    ImportParserSummary;

  canProceedToValidation: boolean;
}

export interface ImportParserFailure {
  success: false;

  file?: ImportFileMetadata;

  issues: ImportParserIssue[];

  error: string;
}

export interface ImportPassportMapping {
  participantRef: string;

  filename: string;

  matchingKey: string;

  source: ImportSourceLocation;
}

export interface ImportInvalidRows {
  participants: number[];

  sportEntries: number[];
}

export type ImportParserResult =
  | ImportParserSuccess
  | ImportParserFailure;