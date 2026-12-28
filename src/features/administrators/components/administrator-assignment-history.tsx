import {
  ArrowRight,
  History,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import type {
  AdministratorAssignmentHistoryRecord,
} from "../types/administrator-assignment.types";


interface Props {
  history: AdministratorAssignmentHistoryRecord[];
}


const dateFormatter =
  new Intl.DateTimeFormat(
    "en-GB",

    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }
  );


export function AdministratorAssignmentHistory({
  history,
}: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="size-5" />

          Assignment history
        </CardTitle>

        <CardDescription>
          Recent administrator role and state changes.
          All dates are displayed in West Africa Time.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {history.length === 0 ? (
          <div className="rounded-lg border border-dashed py-10 text-center">
            <History className="mx-auto mb-3 size-8 text-muted-foreground" />

            <p className="text-sm font-medium">
              No assignment changes
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Future assignment changes will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map(
              (record) => (
                <article
                  key={record.id}
                  className="space-y-4 rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Assignment version
                      {" "}
                      {record.newVersion}
                    </p>

                    <time
                      dateTime={record.createdAt}
                      className="text-xs text-muted-foreground"
                    >
                      {
                        dateFormatter.format(
                          new Date(
                            record.createdAt
                          )
                        )
                      }
                    </time>
                  </div>

                  <div className="grid gap-3 rounded-md bg-muted/40 p-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        Previous assignment
                      </p>

                      <p className="text-sm font-medium">
                        {
                          ADMINISTRATOR_ROLE_LABELS[
                            record.previousRole
                          ]
                        }
                      </p>

                      <p className="text-xs">
                        {
                          record.previousStateName ??
                          "National jurisdiction"
                        }
                      </p>
                    </div>

                    <ArrowRight className="size-4 text-muted-foreground" />

                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">
                        New assignment
                      </p>

                      <p className="text-sm font-medium">
                        {
                          ADMINISTRATOR_ROLE_LABELS[
                            record.newRole
                          ]
                        }
                      </p>

                      <p className="text-xs">
                        {
                          record.newStateName ??
                          "National jurisdiction"
                        }
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      Reason
                    </p>

                    <p className="whitespace-pre-wrap wrap-break-word text-sm">
                      {record.reason}
                    </p>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Changed by:
                    {" "}
                    <span className="font-medium text-foreground">
                      {record.changedByName}
                    </span>
                  </p>
                </article>
              )
            )}
          </div>
        )}

        {history.length === 100 && (
          <p className="mt-4 text-xs text-muted-foreground">
            Showing the latest 100 assignment changes.
          </p>
        )}
      </CardContent>
    </Card>
  );
}