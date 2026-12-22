import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import type {
  ImportIssueCode,
  ImportParserIssue,
  ImportSourceLocation,
} from "../types/import-parser.types";

export class ImportParserError extends Error {
  readonly code: ImportIssueCode;

  readonly source?: ImportSourceLocation;

  constructor(
    code: ImportIssueCode,
    message: string,
    source?: ImportSourceLocation
  ) {
    super(message);

    this.name = "ImportParserError";
    this.code = code;
    this.source = source;
  }

  toIssue(): ImportParserIssue {
    return {
      code: this.code,

      severity: "ERROR",

      message: this.message,

      source: this.source,
    };
  }
}

export function createImportError(
  code: ImportIssueCode,
  message: string,
  source?: ImportSourceLocation,
  participantRef?: string
): ImportParserIssue {
  return {
    code,
    severity: "ERROR",
    message,
    source,
    participantRef,
  };
}

export function createImportWarning(
  code: ImportIssueCode,
  message: string,
  source?: ImportSourceLocation,
  participantRef?: string
): ImportParserIssue {
  return {
    code,
    severity: "WARNING",
    message,
    source,
    participantRef,
  };
}

export class ImportIssueCollector {
  private readonly issues:
    ImportParserIssue[] = [];

  private truncated = false;

  add(issue: ImportParserIssue): void {
    if (this.truncated) {
      return;
    }

    const limit =
      IMPORT_PARSER_LIMITS
        .MAX_REPORTED_ISSUES;

    if (this.issues.length >= limit - 1) {
      this.truncated = true;

      this.issues.push({
        code: "ISSUE_LIMIT_EXCEEDED",

        severity: "ERROR",

        message:
          "Too many spreadsheet issues were detected. Correct the reported issues and upload the file again.",
      });

      return;
    }

    this.issues.push(issue);
  }

  addError(
    code: ImportIssueCode,
    message: string,
    source?: ImportSourceLocation,
    participantRef?: string
  ): void {
    this.add(
      createImportError(
        code,
        message,
        source,
        participantRef
      )
    );
  }

  addWarning(
    code: ImportIssueCode,
    message: string,
    source?: ImportSourceLocation,
    participantRef?: string
  ): void {
    this.add(
      createImportWarning(
        code,
        message,
        source,
        participantRef
      )
    );
  }

  getAll(): ImportParserIssue[] {
    return [...this.issues];
  }

  getErrors(): ImportParserIssue[] {
    return this.issues.filter(
      (issue) =>
        issue.severity === "ERROR"
    );
  }

  getWarnings(): ImportParserIssue[] {
    return this.issues.filter(
      (issue) =>
        issue.severity === "WARNING"
    );
  }

  hasErrors(): boolean {
    return this.issues.some(
      (issue) =>
        issue.severity === "ERROR"
    );
  }

  isTruncated(): boolean {
    return this.truncated;
  }

  getSummary() {
    return {
      errorCount:
        this.getErrors().length,

      warningCount:
        this.getWarnings().length,

      truncated:
        this.truncated,
    };
  }
}

export function normalizeParserError(
  error: unknown
): ImportParserIssue {
  if (
    error instanceof ImportParserError
  ) {
    return error.toIssue();
  }

  return {
    code: "PARSING_FAILED",

    severity: "ERROR",

    message:
      "The spreadsheet could not be processed. Confirm that it uses the supported registration template.",
  };
}