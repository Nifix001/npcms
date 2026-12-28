import {
  Activity,
  Mail,
  ShieldCheck,
  UserCog,
  UserRoundPen,
  Clock,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type {
  AdministratorActivitySummary as Summary,
} from "../types/administrator-activity.types";


interface Props {
  summary: Summary;
}


export function AdministratorActivitySummary({
  summary,
}: Props) {

  const cards = [

    {
      label: "Total activity",
      value: summary.total,
      icon: Activity,
      color: "text-blue-600 dark:text-blue-400",
      background: "bg-blue-500/10",
    },

    {
      label: "Invitation events",
      value: summary.invitations,
      icon: Mail,
      color: "text-violet-600 dark:text-violet-400",
      background: "bg-violet-500/10",
    },

    {
      label: "Assignment changes",
      value: summary.assignmentChanges,
      icon: ShieldCheck,
      color: "text-amber-600 dark:text-amber-400",
      background: "bg-amber-500/10",
    },

    {
      label: "Account status events",
      value: summary.accountStatusChanges,
      icon: UserCog,
      color: "text-green-600 dark:text-green-400",
      background: "bg-green-500/10",
    },

    {
      label: "Profile updates",
      value: summary.profileUpdates,
      icon: UserRoundPen,
      color: "text-cyan-600 dark:text-cyan-400",
      background: "bg-cyan-500/10",
    },

    {
      label: "Last 24 hours",
      value: summary.last24Hours,
      icon: Clock,
      color: "text-primary",
      background: "bg-primary/10",
    },

  ];


  return (

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">

      {cards.map((item) => (

        <Card key={item.label}>

          <CardContent className="flex items-center gap-4 p-4">

            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${item.background}`}
            >

              <item.icon
                className={`size-5 ${item.color}`}
              />

            </div>

            <div className="min-w-0">

              <p className="text-xs text-muted-foreground">

                {item.label}

              </p>

              <p className="mt-1 text-2xl font-semibold tabular-nums">

                {
                  item.value.toLocaleString()
                }

              </p>

            </div>

          </CardContent>

        </Card>

      ))}

    </div>

  );
}