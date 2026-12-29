"use client";

import Link from "next/link";

import { CircleAlert } from "lucide-react";

export default function AuditLogsError({

  reset,

}: {

  error: Error & { digest?: string };

  reset: () => void;

}) {

  return (

    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">

      <CircleAlert className="mb-4 size-10 text-destructive" />

      <h2 className="text-lg font-semibold">

        Unable to load audit logs

      </h2>

      <p className="mt-2 max-w-md text-sm text-muted-foreground">

        The audit records could not be retrieved.
        Please try again or reset your filters.

      </p>

      <div className="mt-5 flex flex-wrap gap-3">

        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >

          Try again

        </button>

        <Link
          href="/audit-logs"
          className="rounded-md border px-4 py-2 text-sm font-medium"
        >

          Reset filters

        </Link>

      </div>

    </div>

  );

}