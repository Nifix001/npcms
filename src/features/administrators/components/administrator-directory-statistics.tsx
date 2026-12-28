import {
  Users,
  ShieldCheck,
  Mail,
  UserX,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type {
  AdministratorDirectorySummary,
} from "../types/administrator-directory.types";


interface Props {
  summary: AdministratorDirectorySummary;
}


export function AdministratorDirectoryStatistics({
  summary,
}: Props) {

  const statistics = [

    {
      label: "Total administrators",

      value: summary.total,

      description:
        "Accounts within your jurisdiction",

      icon: Users,

      color:
        "bg-primary/10 text-primary",
    },

    {
      label: "Active accounts",

      value: summary.active,

      description:
        "Administrators with active access",

      icon: ShieldCheck,

      color:
        "bg-green-500/10 text-green-600 dark:text-green-400",
    },

    {
      label: "Pending invitations",

      value: summary.invited,

      description:
        "Awaiting invitation acceptance",

      icon: Mail,

      color:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },

    {
      label: "Inactive accounts",

      value: summary.inactive,

      description:
        "Accounts without active access",

      icon: UserX,

      color:
        "bg-muted text-muted-foreground",
    },

  ];

  return (

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

      {statistics.map((statistic) => {

        const Icon =
          statistic.icon;

        return (

          <Card key={statistic.label}>

            <CardContent className="space-y-4 p-5">

              <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-medium text-muted-foreground">
                  {statistic.label}
                </p>

                <div
                  className={
                    `flex size-10 shrink-0 items-center justify-center rounded-lg ${statistic.color}`
                  }
                >

                  <Icon className="size-5" />

                </div>

              </div>

              <div className="space-y-1">

                <p className="text-3xl font-bold tabular-nums">

                  {
                    statistic.value.toLocaleString(
                      "en-NG"
                    )
                  }

                </p>

                <p className="text-xs text-muted-foreground">

                  {statistic.description}

                </p>

              </div>

            </CardContent>

          </Card>

        );

      })}

    </div>

  );

}