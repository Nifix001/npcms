import Link from "next/link";

import {
  ChevronRight,
  Trophy,
} from "lucide-react";

export function ChampionshipSettingsLink() {
  return (
    <Link
      href="/settings/championship"
      className="group flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-muted/40"
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Trophy className="size-5" />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">
          Championship and registration
        </h3>

        <p className="mt-1 text-sm text-muted-foreground">
          Manage championship editions,
          registration periods and the
          current competition.
        </p>
      </div>

      <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
    </Link>
  );
}