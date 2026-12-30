import {
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type {
  ChampionshipEdition,
} from "../types/championship-settings.types";

import {
  getRegistrationAvailability,
  REGISTRATION_AVAILABILITY_LABELS,
  formatChampionshipTimestamp,
} from "../utils/championship-settings.utils";

interface ChampionshipRegistrationStatusProps {
  edition: ChampionshipEdition | null;
  serverTime: string;
}

export function ChampionshipRegistrationStatus({
  edition,
  serverTime,
}: ChampionshipRegistrationStatusProps) {
  const availability = getRegistrationAvailability(
    edition,
    Date.parse(serverTime)
  );

  const available =
    availability === "AVAILABLE";

  const Icon = available
    ? CheckCircle2
    : LockKeyhole;

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border p-4",
        available
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-amber-500/30 bg-amber-500/5"
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={cn(
            "mt-0.5 size-5 shrink-0",
            available
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-amber-600 dark:text-amber-400"
          )}
        />

        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {
              REGISTRATION_AVAILABILITY_LABELS[
                availability
              ]
            }
          </p>

          <p className="text-xs text-muted-foreground">
            {available
              ? "New participant registrations are currently permitted."
              : "New participant registrations are currently unavailable."}
          </p>
        </div>
      </div>

      {edition && (
        <div className="grid gap-3 border-t pt-3 text-xs sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">
              Registration opens
            </p>

            <p className="mt-1 font-medium">
              {formatChampionshipTimestamp(
                edition.registrationOpensAt
              )}
            </p>
          </div>

          <div>
            <p className="text-muted-foreground">
              Registration closes
            </p>

            <p className="mt-1 font-medium">
              {formatChampionshipTimestamp(
                edition.registrationClosesAt
              )}
            </p>
          </div>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground">
        Status checked at{" "}
        {formatChampionshipTimestamp(serverTime)}
        {" "}WAT.
      </p>
    </div>
  );
}