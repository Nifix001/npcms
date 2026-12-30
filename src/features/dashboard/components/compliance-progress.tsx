import { cn } from "@/lib/utils";

import {
  formatCompliancePercentage,
  getCompliancePercentage,
} from "../utils/dashboard-compliance.utils";

interface ComplianceProgressProps {
  label: string;

  count: number;

  total: number;

  description?: string;

  tone?:
    | "success"
    | "warning"
    | "neutral";
}

export function ComplianceProgress({
  label,
  count,
  total,
  description,
  tone = "success",
}: ComplianceProgressProps) {
  const percentage =
    getCompliancePercentage(
      count,
      total
    );

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium">
            {label}
          </p>

          {description && (
            <p className="text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums">
            {formatCompliancePercentage(
              count,
              total
            )}
          </p>

          <p className="text-xs text-muted-foreground tabular-nums">
            {count.toLocaleString("en-NG")}
            {" / "}
            {total.toLocaleString("en-NG")}
          </p>
        </div>
      </div>

      <div
        role={
          percentage === null
            ? undefined
            : "progressbar"
        }
        aria-label={label}
        aria-valuemin={
          percentage === null
            ? undefined
            : 0
        }
        aria-valuemax={
          percentage === null
            ? undefined
            : 100
        }
        aria-valuenow={
          percentage ?? undefined
        }
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300",

            tone === "success" &&
              "bg-emerald-600 dark:bg-emerald-500",

            tone === "warning" &&
              "bg-amber-500",

            tone === "neutral" &&
              "bg-primary"
          )}
          style={{
            width: `${Math.min(
              100,
              Math.max(
                0,
                percentage ?? 0
              )
            )}%`,
          }}
        />
      </div>
    </div>
  );
}