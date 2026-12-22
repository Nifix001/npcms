
"use client";

import {
  Loader2,
  X,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Progress,
} from "@/components/ui/progress";

import type {
  ImportParserProgress,
  ImportParserStage,
} from "../types/import-parser.types";

const STAGE_LABELS: Record<
  ImportParserStage,
  string
> = {
  READING_FILE:
    "Reading spreadsheet",

  VALIDATING_STRUCTURE:
    "Validating structure",

  PARSING_PARTICIPANTS:
    "Processing participants",

  PARSING_SPORT_ENTRIES:
    "Processing sporting entries",

  LINKING_RECORDS:
    "Linking registration records",

  NORMALIZING_RECORDS:
    "Checking normalized records",

  COMPLETED:
    "Processing completed",
};

interface ImportParsingProgressProps {
  progress:
    ImportParserProgress | null;

  fileName: string | null;

  onCancel: () => void;
}

export function ImportParsingProgress({
  progress,
  fileName,
  onCancel,
}: ImportParsingProgressProps) {
  const percentage =
    progress && progress.total > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (
                progress.processed /
                progress.total
              ) * 100
            )
          )
        )
      : 0;

  return (
    <div
      className="space-y-4 rounded-lg border bg-card p-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Loader2
            className="mt-1 size-5 shrink-0 animate-spin text-primary"
          />

          <div className="min-w-0">
            <p className="font-medium">
              {progress
                ? STAGE_LABELS[
                    progress.stage
                  ]
                : "Preparing spreadsheet"}
            </p>

            <p className="truncate text-sm text-muted-foreground">
              {fileName}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
        >
          <X className="mr-2 size-4" />
          Cancel
        </Button>
      </div>

      <Progress value={percentage} />

      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">
          {progress?.message ??
            "Preparing registration data..."}
        </span>

        <span className="shrink-0 font-medium">
          {percentage}%
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Progress is measured for the current
        processing stage.
      </p>
    </div>
  );
}
