"use client";

import {
  CreditCard,
  ShieldCheck,
  ShieldX,
  RefreshCw,
  Clock3,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type {
  IdCardSummary,
} from "../types/id-card.types";

interface Props {
  summary?: IdCardSummary;

  loading?: boolean;
}

export function IdCardDashboardStatistics({
  summary,
  loading = false,
}: Props) {
  const statistics = [
    {
      label: "Total Cards",

      value:
        summary?.totalCards,

      icon: CreditCard,

      color:
        "text-blue-600 dark:text-blue-400",

      background:
        "bg-blue-50 dark:bg-blue-950/50",
    },
    {
      label: "Active Cards",

      value:
        summary?.activeCards,

      icon: ShieldCheck,

      color:
        "text-emerald-600 dark:text-emerald-400",

      background:
        "bg-emerald-50 dark:bg-emerald-950/50",
    },
    {
      label: "Revoked Cards",

      value:
        summary?.revokedCards,

      icon: ShieldX,

      color:
        "text-red-600 dark:text-red-400",

      background:
        "bg-red-50 dark:bg-red-950/50",
    },
    {
      label: "Superseded Cards",

      value:
        summary?.supersededCards,

      icon: RefreshCw,

      color:
        "text-slate-600 dark:text-slate-400",

      background:
        "bg-slate-100 dark:bg-slate-800",
    },
    {
      label: "Expired Cards",

      value:
        summary?.expiredCards,

      icon: Clock3,

      color:
        "text-amber-600 dark:text-amber-400",

      background:
        "bg-amber-50 dark:bg-amber-950/50",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {statistics.map((item) => {
        const Icon = item.icon;

        return (
          <Card
            key={item.label}
            className="shadow-none"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`rounded-lg p-2.5 ${item.background}`}
                >
                  <Icon
                    className={`size-5 ${item.color}`}
                  />
                </div>
              </div>

              <p className="mt-4 text-sm text-muted-foreground">
                {item.label}
              </p>

              {loading ? (
                <div className="mt-2 h-8 w-20 animate-pulse rounded bg-muted" />
              ) : (
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {item.value === undefined
                    ? "—"
                    : item.value.toLocaleString(
                        "en-NG"
                      )}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}