import {
  Activity,
  CheckCircle2,
  CircleAlert,
  ShieldAlert,
  CircleHelp,
} from "lucide-react";

import type {
  AuditQuerySummary,
} from "../types/audit-query.types";

interface AuditSummaryCardsProps {
  summary: AuditQuerySummary;
}

export function AuditSummaryCards({
  summary,
}: AuditSummaryCardsProps) {

  const cards = [

    {
      title: "Total events",
      value: summary.total,
      icon: Activity,
      color: "text-foreground",
    },

    {
      title: "Successful",
      value: summary.successful,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
    },

    {
      title: "Failed",
      value: summary.failed,
      icon: CircleAlert,
      color: "text-red-600 dark:text-red-400",
    },

    {
      title: "Access denied",
      value: summary.denied,
      icon: ShieldAlert,
      color: "text-amber-600 dark:text-amber-400",
    },

    {
      title: "Unspecified outcome",
      value: summary.unspecified,
      icon: CircleHelp,
      color: "text-muted-foreground",
    },

  ];

  return (

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

      {cards.map((card) => {

        const Icon = card.icon;

        return (

          <div
            key={card.title}
            className="rounded-xl border bg-card p-5 shadow-sm"
          >

            <div className="flex items-center justify-between gap-2">

              <p className="text-sm font-medium text-muted-foreground">
                {card.title}
              </p>

              <Icon
                className={`size-4 ${card.color}`}
              />

            </div>

            <p className={`mt-3 text-2xl font-bold ${card.color}`}>

              {card.value.toLocaleString("en-NG")}

            </p>

          </div>

        );

      })}

    </div>

  );

}