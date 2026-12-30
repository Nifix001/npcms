import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";

import {
  Skeleton,
} from "@/components/ui/skeleton";

interface DashboardAnalyticsSkeletonProps {
  cardCount?: number;
}

export function DashboardAnalyticsSkeleton({
  cardCount = 8,
}: DashboardAnalyticsSkeletonProps) {
  return (
    <div
      className="space-y-6"
      role="status"
      aria-label="Loading dashboard statistics"
      aria-busy="true"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from(
          { length: cardCount },
          (_, index) => (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="size-10 rounded-lg" />
              </CardHeader>

              <CardContent className="space-y-3">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </CardContent>
            </Card>
          )
        )}
      </div>

      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </CardHeader>

        <CardContent className="grid gap-6 md:grid-cols-2">
          {Array.from(
            { length: 4 },
            (_, index) => (
              <div
                key={index}
                className="space-y-3"
              >
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-2 w-full rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}