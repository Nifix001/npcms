
import { FolderOpen } from "lucide-react";

interface JobHistoryEmptyStateProps {
  title?: string;
  description?: string;
}

export function JobHistoryEmptyState({
  title = "No jobs found",
  description = "Jobs will appear here when they are created.",
}: JobHistoryEmptyStateProps) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
      <div className="rounded-full bg-muted p-4">
        <FolderOpen className="size-7 text-muted-foreground" />
      </div>

      <h3 className="font-semibold">
        {title}
      </h3>

      <p className="max-w-sm text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
