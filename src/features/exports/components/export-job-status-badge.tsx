import {
  EXPORT_STATUS_LABELS,
} from "../constants/export.constants";

import type {
  ExportJobStatus,
} from "../types/export-job.types";

const STATUS_CLASSES: Record<
  ExportJobStatus,
  string
> = {
  PENDING:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",

  PROCESSING:
    "bg-blue-500/10 text-blue-700 dark:text-blue-400",

  COMPLETED:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",

  FAILED:
    "bg-red-500/10 text-red-700 dark:text-red-400",

  CANCELLED:
    "bg-muted text-muted-foreground",

  EXPIRED:
    "bg-muted text-muted-foreground",
};

interface Props {
  status: ExportJobStatus;
}

export function ExportJobStatusBadge({
  status,
}: Props) {
  return (
    <span
      className={[
        "inline-flex rounded-full px-2.5 py-1",
        "text-xs font-medium",
        STATUS_CLASSES[status],
      ].join(" ")}
    >
      {EXPORT_STATUS_LABELS[status]}
    </span>
  );
}