import { cn } from "@/lib/utils";

import type {
  VerificationStatus,
} from "../types/participant.types";

const statuses: Record<
  VerificationStatus,
  { label: string; className: string }
> = {
  VERIFIED: {
    label: "Verified",
    className:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },

  PENDING: {
    label: "Pending",
    className:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },

  REJECTED: {
    label: "Rejected",
    className:
      "bg-red-500/10 text-red-600 dark:text-red-400",
  },

  CORRECTION_REQUIRED: {
    label: "Correction Required",
    className:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
};

export function ParticipantStatus({
  status,
}: {
  status: VerificationStatus;
}) {
  const config = statuses[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        config.className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  );
}
