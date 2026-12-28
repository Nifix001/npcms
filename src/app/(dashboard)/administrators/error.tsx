"use client";

import Link from "next/link";

import {
  AlertTriangle,
  RefreshCw,
  LayoutDashboard,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

interface AdministratorErrorProps {
  error: Error & {
    digest?: string;
  };

  reset: () => void;
}

export default function AdministratorError({
  error,
  reset,
}: AdministratorErrorProps) {

  return (

    <div className="flex min-h-100 items-center justify-center p-6">

      <div
        role="alert"
        className="w-full max-w-lg space-y-5 rounded-xl border bg-card p-8 text-center"
      >

        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-destructive/10">

          <AlertTriangle className="size-8 text-destructive" />

        </div>

        <div className="space-y-2">

          <h2 className="text-xl font-semibold">

            Unable to load administrator management

          </h2>

          <p className="text-sm leading-relaxed text-muted-foreground">

            An unexpected error occurred while processing
            your request. Please try again.

          </p>

          {error.digest && (

            <p className="break-all text-xs text-muted-foreground">

              Reference: {error.digest}

            </p>

          )}

        </div>

        <div className="flex flex-wrap justify-center gap-3">

          <Button
            type="button"
            onClick={reset}
          >

            <RefreshCw className="mr-2 size-4" />

            Try again

          </Button>

          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors hover:bg-muted"
          >

            <LayoutDashboard className="size-4" />

            Dashboard

          </Link>

        </div>

      </div>

    </div>

  );
}