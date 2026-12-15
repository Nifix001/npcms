
import { Skeleton } from "@/components/ui/skeleton";

export function JobHistorySkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading job history"
      className="space-y-4"
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-lg border p-4"
        >
          <Skeleton className="size-10 rounded-lg" />

          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>

          <Skeleton className="h-6 w-24" />
        </div>
      ))}
    </div>
  );
}
