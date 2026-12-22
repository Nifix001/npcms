
import type {
  IMPORT_VALIDATION_STATUSES,
  IMPORT_VALIDATION_ERROR_CODES,
  IMPORT_VALIDATION_SEVERITIES,
} from "../constants/import-validation.constants";

import type {
  ImportValidationParticipantInput,
  ImportValidationSportEntryInput,
} from "../schemas/import-validation.schema";

import type {
  TemplateReferenceData,
  TemplateSchool,
  TemplateSport,
  TemplateEvent,
} from "./registration-template.types";

import type {
  ImportSourceLocation,
} from "./import-parser.types";

export type ImportValidationStatus =
  (typeof IMPORT_VALIDATION_STATUSES)[number];

export type ImportValidationErrorCode =
  (typeof IMPORT_VALIDATION_ERROR_CODES)[number];

export type ImportValidationSeverity =
  (typeof IMPORT_VALIDATION_SEVERITIES)[number];

export interface ImportValidationIssue {
  code: ImportValidationErrorCode;

  severity: ImportValidationSeverity;

  message: string;

  source: ImportSourceLocation;

  participantRef: string;

  field?: string;
}

export interface ImportValidationContext {
  adminId: string;

  stateId: string;

  editionId: string;

  reference: TemplateReferenceData;

  validatedAt: string;
}

export interface ImportReferenceIndex {
  schoolsByCode: ReadonlyMap<
    string,
    TemplateSchool
  >;

  sportsByCode: ReadonlyMap<
    string,
    TemplateSport
  >;

  eventsBySportAndCode: ReadonlyMap<
    string,
    TemplateEvent
  >;

  eventCodes: ReadonlySet<string>;
}

export interface ResolvedImportSportEntry {
  source: ImportSourceLocation;

  participantRef: string;

  sportId: string;

  eventId: string | null;

  sport: TemplateSport;

  event: TemplateEvent | null;

  attributes:
    ImportValidationSportEntryInput["attributes"];
}

export interface ResolvedImportParticipant {
  input: ImportValidationParticipantInput;

  stateId: string;

  editionId: string;

  schoolId: string | null;

  school: TemplateSchool | null;

  sports: ResolvedImportSportEntry[];

  issues: ImportValidationIssue[];
}

export interface ImportReferenceResolutionResult {
  participants:
    ResolvedImportParticipant[];

  issues:
    ImportValidationIssue[];

  resolvedSchools: number;

  resolvedSportEntries: number;

  unresolvedParticipants: number;
}

export interface ImportValidationSummary {
  totalParticipants: number;

  validParticipants: number;

  invalidParticipants: number;

  duplicateParticipants: number;

  totalSportEntries: number;

  errorCount: number;

  warningCount: number;
}
