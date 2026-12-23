import type {
  PhotoMatchingSummary as Summary,
} from "../types/photo-matching.types";

interface PhotoMatchingSummaryProps {
  summary: Summary;
}

export function PhotoMatchingSummary({
  summary,
}: PhotoMatchingSummaryProps) {
  const stats = [
    {
      label: "Total photographs",

      value: summary.totalFiles,

      color: "text-foreground",
    },
    {
      label: "Matched",

      value: summary.matchedFiles,

      color:
        "text-green-600 dark:text-green-400",
    },
    {
      label: "Unmatched",

      value: summary.unmatchedFiles,

      color:
        "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Conflicts",

      value: summary.conflictingFiles,

      color: "text-destructive",
    },
    {
      label: "Existing photographs",

      value: summary.existingPhotoFiles,

      color: "text-foreground",
    },
    {
      label: "Ready for upload",

      value: summary.readyFiles,

      color:
        "text-green-600 dark:text-green-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-lg border bg-card p-4"
        >
          <p className="text-xs text-muted-foreground">
            {stat.label}
          </p>

          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${stat.color}`}
          >
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}