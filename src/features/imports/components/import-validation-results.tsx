"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ImportValidationRunResult, ImportValidationPreviewRow } from "../types/import-validation-run.types";

type RowFilter = "ALL" | "READY" | "REVIEW" | "INVALID" | "DUPLICATE";
const PAGE_SIZE = 10;

function rowCategory(row: ImportValidationPreviewRow): Exclude<RowFilter, "ALL"> {
  if (row.status !== "VALID") return row.status;
  return row.requiresManualReview ? "REVIEW" : "READY";
}

const statusLabels = {
  READY: "Ready",
  REVIEW: "Manual review",
  INVALID: "Invalid",
  DUPLICATE: "Duplicate",
} as const;

interface ImportValidationResultsProps {
  result: ImportValidationRunResult;

  registrationCompleted?: boolean;
}

export function ImportValidationResults({
  result,
  registrationCompleted = false,
}: ImportValidationResultsProps) {
  const [filter, setFilter] = useState<RowFilter>("ALL");
  const [page, setPage] = useState(1);

  const { summary } = result;
  const filtered = result.rows.filter((row) => filter === "ALL" || rowCategory(row) === filter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section aria-label="Database validation results" className="space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">
            {registrationCompleted
              ? "Original validation results"
              : "Database validation results"}
          </h3>
          <p className="text-xs text-muted-foreground">
            Validated {new Date(result.validatedAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}
          </p>
        </div>
        <Badge variant={result.jobStatus === "READY" ? "default" : "destructive"}>
          {result.jobStatus === "READY" ? "Validation complete" : "No eligible rows"}
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          ["Total participants", summary.totalParticipants],
          ["Valid (including review)", summary.validParticipants],
          ["Ready for registration", summary.readyParticipants],
          ["Manual review", summary.participantsRequiringReview],
          ["Invalid", summary.invalidParticipants],
          ["Duplicates", summary.duplicateParticipants],
        ].map(([label, count]) => (
          <div key={label} className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{count}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <label htmlFor="import-validation-filter" className="text-sm font-medium">Filter results</label>
        <select
          id="import-validation-filter"
          value={filter}
          onChange={(event) => { setFilter(event.target.value as RowFilter); setPage(1); }}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm sm:w-auto"
        >
          <option value="ALL">All participants</option>
          <option value="READY">Ready for registration</option>
          <option value="REVIEW">Manual review</option>
          <option value="INVALID">Invalid</option>
          <option value="DUPLICATE">Duplicates</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th scope="col" className="p-3">Row / reference</th>
              <th scope="col" className="p-3">School</th>
              <th scope="col" className="p-3">Status</th>
              <th scope="col" className="p-3">Validation details</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const category = rowCategory(row);
              return (
                <tr key={row.rowNumber} className="border-t align-top">
                  <td className="p-3">
                    <p className="font-medium">{row.rowNumber}</p>
                    <p className="break-all text-xs text-muted-foreground">{row.participantRef}</p>
                  </td>
                  <td className="p-3">{row.schoolName ?? "Unresolved"}</td>
                  <td className="p-3">
                    <Badge variant={category === "READY" ? "default" : category === "REVIEW" ? "outline" : "destructive"}>
                      {statusLabels[category]}
                    </Badge>
                  </td>
                  <td className="min-w-52 space-y-1 p-3">
                    {row.issues.length ? row.issues.map((issue, index) => (
                      <p key={index} className={issue.severity === "ERROR" ? "text-xs text-destructive" : "text-xs text-amber-700 dark:text-amber-400"}>
                        {issue.source.worksheet}, row {issue.source.rowNumber}
                        {issue.source.column ? ` · ${issue.source.column}` : ""}: {issue.message}
                      </p>
                    )) : <span className="text-xs text-muted-foreground">{row.issueCount ? "Details omitted from this preview" : "No validation issues"}</span>}
                    {row.issueCount > row.issues.length && (
                      <p className="text-xs text-muted-foreground">{row.issueCount - row.issues.length} more issues not shown.</p>
                    )}
                  </td>
                </tr>
              );
            })}
            {!visible.length && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No matching rows.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{filtered.length} matching rows</span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Previous results page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span>{currentPage} / {totalPages}</span>
          <Button type="button" variant="outline" size="icon" aria-label="Next results page" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {registrationCompleted
          ? "These are the original validation results. Refer to the final registration summary for the actual registration outcome."
          : "Validation is a preview, not registration. Rows requiring manual review are not eligible for automatic registration. The database will be checked again before creating participant records."}
      </p>
    </section>
  );
}
