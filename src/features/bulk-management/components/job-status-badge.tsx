
import { Badge } from "@/components/ui/badge";

import {
  BULK_JOB_STATUS_LABELS,
} from "../constants/bulk-management.constants";

import type {
  BulkJobStatus,
} from "../types/bulk-management.types";

const STATUS_STYLES: Record<BulkJobStatus, string> = {
  DRAFT:
    "border-slate-500/20 bg-slate-500/10 text-slate-600 dark:text-slate-300",

  VALIDATING:
    "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",

  READY:
    "border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",

  PROCESSING:
    "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",

  COMPLETED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",

  PARTIALLY_COMPLETED:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",

  FAILED:
    "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",

  CANCELLED:
    "border-slate-500/20 bg-slate-500/10 text-slate-600 dark:text-slate-300",
};

interface JobStatusBadgeProps {
  status: BulkJobStatus;
}

export function JobStatusBadge({
  status,
}: JobStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={STATUS_STYLES[status]}
    >
      {BULK_JOB_STATUS_LABELS[status]}
    </Badge>
  );
}
