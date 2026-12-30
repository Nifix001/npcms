import {
  Users,
} from "lucide-react";

import {
  formatParticipationCount,
  formatParticipationRate,
  getTopParticipation,
} from "../utils/dashboard-participation.utils";

import type {
  ParticipationRankingPoint,
} from "../types/dashboard-participation.types";

interface ParticipationRankingChartProps {
  records: ParticipationRankingPoint[];

  limit?: number;
}

export function ParticipationRankingChart({
  records,

  limit = 10,
}: ParticipationRankingChartProps) {
  const ranked = getTopParticipation(
    records,
    limit
  );

  const maximum = Math.max(
    1,

    ...ranked.map(
      (record) => record.participants
    )
  );

  if (ranked.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed">
        <Users
          className="size-8 text-muted-foreground"
          aria-hidden="true"
        />

        <p className="text-sm text-muted-foreground">
          No participation records available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm bg-primary/25" />

          Registered
        </div>

        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm bg-primary" />

          Verified
        </div>
      </div>

      {ranked.map((record, index) => (
        <div
          key={record.id}
          className="space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                {index + 1}.
              </span>

              <p className="truncate text-sm font-medium">
                {record.name}
              </p>
            </div>

            <p className="shrink-0 text-sm font-semibold tabular-nums">
              {formatParticipationCount(
                record.participants
              )}
            </p>
          </div>

          <div
            role="img"
            aria-label={`${record.name}: ${record.participants} registered, ${record.verified} verified`}
            className="h-3 overflow-hidden rounded-sm bg-muted"
          >
            <div
              className="relative h-full rounded-sm bg-primary/25"
              style={{
                width: `${
                  (record.participants / maximum) *
                  100
                }%`,
              }}
            >
              <div
                className="h-full rounded-sm bg-primary"
                style={{
                  width: `${
                    (record.verified /
                      record.participants) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="flex justify-between text-xs text-muted-foreground">
            <span>
              {formatParticipationCount(
                record.verified
              )}{" "}
              verified
            </span>

            <span>
              {formatParticipationRate(
                record.verified,

                record.participants
              )}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}