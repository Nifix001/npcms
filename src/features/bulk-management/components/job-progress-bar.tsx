
import { Progress } from "@/components/ui/progress";

interface JobProgressBarProps {
  percentage: number;
  processed: number;
  total: number;
  successful?: number;
  label?: string;
}

export function JobProgressBar({
  percentage,
  processed,
  total,
  successful,
  label = "Processing progress",
}: JobProgressBarProps) {
  const value = Number.isFinite(percentage)
    ? Math.min(100, Math.max(0, percentage))
    : 0;

  return (
    <div className="min-w-40 space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">
          {label}
        </span>

        <span className="font-medium">
          {value}%
        </span>
      </div>

      <Progress
        value={value}
        aria-label={label}
        className="h-2"
      />

      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {processed.toLocaleString("en-NG")} /{" "}
          {total.toLocaleString("en-NG")} processed
        </span>

        {successful !== undefined && (
          <span className="text-emerald-600 dark:text-emerald-400">
            {successful.toLocaleString("en-NG")} successful
          </span>
        )}
      </div>
    </div>
  );
}
