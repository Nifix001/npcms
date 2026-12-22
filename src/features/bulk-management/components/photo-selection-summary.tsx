import {
  Images,
  CheckCircle2,
  AlertCircle,
  HardDrive,
} from "lucide-react";

import type {
  PhotoSelectionSummary as Summary,
} from "../types/photo-selection.types";

import {
  formatFileSize,
} from "../utils/format-file-size";

interface PhotoSelectionSummaryProps {
  summary: Summary;
}

export function PhotoSelectionSummary({
  summary,
}: PhotoSelectionSummaryProps) {
  const items = [
    {
      label: "Selected photographs",

      value: summary.totalFiles,

      icon: Images,

      color: "text-foreground",
    },
    {
      label: "Valid photographs",

      value: summary.validFiles,

      icon: CheckCircle2,

      color:
        "text-green-600 dark:text-green-400",
    },
    {
      label: "Invalid photographs",

      value: summary.invalidFiles,

      icon: AlertCircle,

      color: "text-destructive",
    },
    {
      label: "Total file size",

      value: formatFileSize(
        summary.totalBytes
      ),

      icon: HardDrive,

      color: "text-foreground",
    },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="space-y-3 rounded-lg border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {item.label}
                </p>

                <Icon
                  className={`size-4 shrink-0 ${item.color}`}
                />
              </div>

              <p
                className={`text-2xl font-semibold tabular-nums ${item.color}`}
              >
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {summary.duplicateFiles > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm"
        >
          {summary.duplicateFiles} photographs
          have conflicting filenames.

          Remove or rename the conflicting
          files before participant matching.
        </div>
      )}
    </div>
  );
}