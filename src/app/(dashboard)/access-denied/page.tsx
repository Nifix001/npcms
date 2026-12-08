
import Link from "next/link";

import {
  ShieldAlert,
  ArrowLeft,
  LayoutDashboard,
} from "lucide-react";


import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  ADMIN_ROLE_LABELS,
} from "@/types/auth.types";

export default async function AccessDeniedPage() {
  const admin = await requireAdmin();

  return (
    <div className="flex min-h-[65vh] items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-6 text-center">
        <div className="mx-auto flex size-24 items-center justify-center rounded-full bg-destructive/10">
          <ShieldAlert className="size-12 text-destructive" />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-destructive">
            Error 403
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Access Denied
          </h1>

          <p className="text-muted-foreground">
            You do not have the required permissions
            to access this resource.
          </p>
        </div>

        <div className="space-y-2 rounded-xl border bg-card p-5 text-left">
          <p className="text-sm text-muted-foreground">
            Signed in as
          </p>

          <p className="font-semibold">
            {admin.fullName}
          </p>

          <p className="text-sm text-muted-foreground">
            {ADMIN_ROLE_LABELS[admin.role]}
          </p>

          {admin.stateName && (
            <p className="text-sm text-muted-foreground">
              Jurisdiction: {admin.stateName}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            <LayoutDashboard className="mr-2 size-4" />
            Return to Dashboard
          </Link>

          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <ArrowLeft className="mr-2 size-4" />
            Home
          </Link>
        </div>

        <p className="text-xs text-muted-foreground">
          Contact an authorized system administrator
          if you believe you should have access.
        </p>
      </div>
    </div>
  );
}
