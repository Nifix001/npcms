import {
  Skeleton,
} from "@/components/ui/skeleton";

export default function AdministratorLoading() {

  return (

    <div
      role="status"
      aria-label="Loading administrator management"
      className="space-y-6"
    >

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="space-y-3">

          <Skeleton className="h-8 w-64 max-w-full" />

          <Skeleton className="h-4 w-80 max-w-full" />

        </div>

        <Skeleton className="h-10 w-44" />

      </div>

      <Skeleton className="h-20 w-full rounded-lg" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {Array.from({ length: 4 }).map((_, index) => (

          <div
            key={index}
            className="space-y-4 rounded-lg border p-5"
          >

            <Skeleton className="size-10 rounded-lg" />

            <Skeleton className="h-4 w-28" />

            <Skeleton className="h-8 w-16" />

          </div>

        ))}

      </div>

      <div className="space-y-4 rounded-lg border p-4">

        <div className="flex flex-wrap gap-3">

          <Skeleton className="h-10 min-w-48 flex-1" />

          <Skeleton className="h-10 w-36" />

          <Skeleton className="h-10 w-36" />

        </div>

        <Skeleton className="h-12 w-full" />

        {Array.from({ length: 6 }).map((_, index) => (

          <Skeleton
            key={index}
            className="h-16 w-full"
          />

        ))}

      </div>

      <span className="sr-only">

        Loading administrator management.

      </span>

    </div>

  );
}