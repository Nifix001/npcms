
"use client";

import {
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Image,
  RotateCcw,
  Loader2,
  Users,
  Trophy,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Badge,
} from "@/components/ui/badge";

import {
  Progress,
} from "@/components/ui/progress";

import type {
  ImportParserResult,
} from "../types/import-parser.types";

const PAGE_SIZE = 10;

interface ImportParsingResultsProps {
  result: ImportParserResult;

  onReset: () => void;
  onValidate: () => void;
  isValidating: boolean;
  validationComplete: boolean;
  canValidate: boolean;
}

export function ImportParsingResults({
  result,
  onReset,
  onValidate,
  isValidating,
  validationComplete,
  canValidate,
}: ImportParsingResultsProps) {
  const [page, setPage] =
    useState(1);

  const [filter, setFilter] =
    useState<
      "ALL" | "ERROR" | "WARNING"
    >("ALL");

  const filteredIssues =
    result.issues.filter(
      (issue) =>
        filter === "ALL" ||
        issue.severity === filter
    );

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredIssues.length /
      PAGE_SIZE
    )
  );

  const currentPage =
    Math.min(page, totalPages);

  const visibleIssues =
    filteredIssues.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
    );

  const summary =
    result.success
      ? result.summary
      : null;

  const passportCoverage =
    summary &&
    summary.participantRows > 0
      ? Math.round(
          (
            summary
              .participantsWithPassportFilename /
            summary.participantRows
          ) * 100
        )
      : 0;

  return (
    <div className="space-y-5 rounded-lg border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <FileSpreadsheet
            className="mt-1 size-6 shrink-0 text-primary"
          />

          <div className="min-w-0">
            <h3 className="font-semibold">
              Spreadsheet Results
            </h3>

            <p className="break-all text-sm text-muted-foreground">
              {result.file?.fileName ??
                "Registration spreadsheet"}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isValidating}
          onClick={onReset}
        >
          <RotateCcw className="mr-2 size-4" />
          Upload another file
        </Button>
      </div>

      {result.success && summary ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: "Participants",

                value:
                  summary.participantRows,

                icon: Users,
              },
              {
                label: "Sporting entries",

                value:
                  summary.sportEntryRows,

                icon: Trophy,
              },
              {
                label: "Passport filenames",

                value:
                  summary
                    .participantsWithPassportFilename,

                icon: Image,
              },
              {
                label: "Parsing errors",

                value:
                  summary.errorCount,

                icon: AlertCircle,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="space-y-2 rounded-lg border p-3"
              >
                <stat.icon className="size-4 text-muted-foreground" />

                <p className="text-2xl font-semibold tabular-nums">
                  {stat.value.toLocaleString()}
                </p>

                <p className="text-xs text-muted-foreground">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm">
            <div>
              <p className="text-muted-foreground">
                Participants with sports
              </p>

              <p className="text-lg font-semibold">
                {summary.participantsWithSports}
              </p>
            </div>

            <div>
              <p className="text-muted-foreground">
                Participants without sports
              </p>

              <p className="text-lg font-semibold">
                {summary.participantsWithoutSports}
              </p>
            </div>

            <div>
              <p className="text-muted-foreground">
                Flagged participant records
              </p>

              <p className="text-lg font-semibold">
                {result.invalidRows.participants.length}
              </p>
            </div>

            <div>
              <p className="text-muted-foreground">
                Flagged sporting entries
              </p>

              <p className="text-lg font-semibold">
                {result.invalidRows.sportEntries.length}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">
                Passport filename coverage
              </p>

              <span className="text-sm font-semibold">
                {passportCoverage}%
              </span>
            </div>

            <Progress value={passportCoverage} />

            <p className="text-xs text-muted-foreground">
              {summary.participantsWithPassportFilename}
              {" of "}
              {summary.participantRows}
              {" participants supplied a passport filename. "}
              This does not mean photographs have
              been uploaded.
            </p>
          </div>

          <div className="rounded-lg border p-4">
            <div className="flex items-start gap-3">
              {result.canProceedToValidation ? (
                <CheckCircle2
                  className="mt-0.5 size-5 shrink-0 text-green-600 dark:text-green-400"
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 size-5 shrink-0 text-destructive"
                />
              )}

              <div>
                <p className="font-medium">
                  {result.canProceedToValidation
                    ? "Spreadsheet parsing successful"
                    : "Spreadsheet corrections required"}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {result.canProceedToValidation
                    ? "The records are structurally ready for database-backed validation."
                    : "Correct the reported spreadsheet errors before continuing."}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : !result.success ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 p-4"
        >
          <AlertCircle className="size-5 shrink-0 text-destructive" />

          <div>
            <p className="font-medium text-destructive">
              Spreadsheet processing failed
            </p>

            <p className="mt-1 text-sm">
              {result.error}
            </p>
          </div>
        </div>
      ) : null}

      {result.issues.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="font-medium">
              Spreadsheet issues
            </h4>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  "ALL",
                  "ERROR",
                  "WARNING",
                ] as const
              ).map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={
                    filter === value
                      ? "default"
                      : "outline"
                  }
                  onClick={() => {
                    setFilter(value);
                    setPage(1);
                  }}
                >
                  {value === "ALL"
                    ? "All"
                    : value === "ERROR"
                      ? "Errors"
                      : "Warnings"}
                </Button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3 font-medium">
                    Type
                  </th>

                  <th className="p-3 font-medium">
                    Worksheet
                  </th>

                  <th className="p-3 font-medium">
                    Row
                  </th>

                  <th className="p-3 font-medium">
                    Column
                  </th>

                  <th className="p-3 font-medium">
                    Issue
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleIssues.map(
                  (issue, index) => (
                    <tr
                      key={`${currentPage}-${index}`}
                      className="border-t align-top"
                    >
                      <td className="p-3">
                        <Badge
                          variant={
                            issue.severity === "ERROR"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {issue.severity}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap p-3">
                        {issue.source?.worksheet ??
                          "File"}
                      </td>

                      <td className="p-3">
                        {issue.source?.rowNumber ??
                          "—"}
                      </td>

                      <td className="p-3">
                        {issue.source?.column ??
                          "—"}
                      </td>

                      <td className="min-w-56 p-3">
                        {issue.message}
                      </td>
                    </tr>
                  )
                )}

                {visibleIssues.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-6 text-center text-muted-foreground"
                    >
                      No matching issues.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {filteredIssues.length} issues
              {" · "}
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Previous page"
                disabled={currentPage <= 1}
                onClick={() =>
                  setPage(currentPage - 1)
                }
              >
                <ChevronLeft className="size-4" />
              </Button>

              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Next page"
                disabled={
                  currentPage >= totalPages
                }
                onClick={() =>
                  setPage(currentPage + 1)
                }
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {result.success && !validationComplete && (
        <div className="space-y-2 border-t pt-4">
          <Button
            type="button"
            className="w-full sm:w-auto"
            disabled={!canValidate || !result.canProceedToValidation || isValidating}
            onClick={onValidate}
          >
            {isValidating && <Loader2 className="mr-2 size-4 animate-spin" />}
            {isValidating ? "Validating against database..." : "Continue to Database Validation"}
          </Button>
          <p className="text-xs text-muted-foreground">
            The server will check school, sport, eligibility, and duplicate records.
            This step does not register participants.
          </p>
        </div>
      )}
    </div>
  );
}
