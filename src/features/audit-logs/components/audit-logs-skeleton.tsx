export function AuditLogsSkeleton() {

  return (

    <div
      className="animate-pulse space-y-6"
      role="status"
      aria-label="Loading audit records"
    >

      <div className="space-y-2">

        <div className="h-8 w-48 rounded-md bg-muted" />

        <div className="h-4 w-full max-w-md rounded-md bg-muted" />

      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

        {Array.from({ length: 5 }).map((_, index) => (

          <div
            key={index}
            className="space-y-4 rounded-xl border p-5"
          >

            <div className="h-4 w-24 rounded bg-muted" />

            <div className="h-8 w-16 rounded bg-muted" />

          </div>

        ))}

      </div>

      <div className="space-y-4 rounded-xl border p-5">

        <div className="h-5 w-36 rounded bg-muted" />

        <div className="h-10 rounded bg-muted" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {Array.from({ length: 8 }).map((_, index) => (

            <div
              key={index}
              className="h-10 rounded bg-muted"
            />

          ))}

        </div>

      </div>

      <div className="space-y-4 rounded-xl border p-5">

        {Array.from({ length: 8 }).map((_, index) => (

          <div
            key={index}
            className="h-12 rounded bg-muted"
          />

        ))}

      </div>

      <span className="sr-only">
        Loading audit logs.
      </span>

    </div>

  );

}