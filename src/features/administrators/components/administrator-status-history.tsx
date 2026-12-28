import {
  History,
  ShieldCheck,
  ShieldOff,
  ArrowRight,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type {
  AdministratorStatusHistoryRecord,
} from "../types/administrator-status.types";


interface Props {
  history: AdministratorStatusHistoryRecord[];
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


export function AdministratorStatusHistory({
  history,
}: Props) {

  return (

    <Card>

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          <History className="size-5" />

          Account status history

        </CardTitle>

        <CardDescription>

          Recent activation and deactivation events.
          All dates are displayed in West Africa Time.

        </CardDescription>

      </CardHeader>


      <CardContent>

        {history.length === 0 ? (

          <div className="rounded-lg border border-dashed py-12 text-center">

            <History className="mx-auto mb-3 size-8 text-muted-foreground" />

            <p className="text-sm font-medium">

              No status changes recorded

            </p>

            <p className="mt-1 text-xs text-muted-foreground">

              Future activation and deactivation
              events will appear here.

            </p>

          </div>

        ) : (

          <div className="space-y-4">

            {history.map((record) => (

              <article

                key={record.id}

                className="space-y-4 rounded-lg border p-4"

              >

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div className="flex items-center gap-2">

                    {record.newActive ? (

                      <ShieldCheck className="size-5 text-green-600" />

                    ) : (

                      <ShieldOff className="size-5 text-destructive" />

                    )}

                    <p className="text-sm font-medium">

                      {
                        record.newActive

                          ? "Account activated"

                          : "Account deactivated"
                      }

                    </p>

                  </div>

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


                <div className="flex items-center gap-3 rounded-md bg-muted/40 p-3 text-sm">

                  <span>

                    {
                      record.previousActive
                        ? "Active"
                        : "Inactive"
                    }

                  </span>

                  <ArrowRight className="size-4 text-muted-foreground" />

                  <span className="font-medium">

                    {
                      record.newActive
                        ? "Active"
                        : "Inactive"
                    }

                  </span>

                </div>


                <div className="space-y-1">

                  <p className="text-xs font-medium text-muted-foreground">

                    Reason

                  </p>

                  <p className="whitespace-pre-wrap wrap-break-word text-sm">

                    {record.reason}

                  </p>

                </div>


                <div className="space-y-1 text-xs text-muted-foreground">

                  <p>

                    Changed by:
                    {" "}

                    <span className="font-medium text-foreground">

                      {record.changedByName}

                    </span>

                  </p>

                  <p>

                    Status version:
                    {" "}
                    {record.newVersion}

                  </p>

                </div>

              </article>

            ))}

          </div>

        )}


        {history.length === 100 && (

          <p className="mt-4 text-xs text-muted-foreground">

            Showing the latest 100 account status changes.

          </p>

        )}

      </CardContent>

    </Card>

  );
}