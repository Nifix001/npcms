import {
  History,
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
  AdministratorProfileHistoryRecord,
} from "../types/profile.types";


interface Props {
  history: AdministratorProfileHistoryRecord[];
}


const formatter =
  new Intl.DateTimeFormat(
    "en-GB",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Lagos",
    }
  );


export function ProfileChangeHistory({
  history,
}: Props) {

  return (

    <Card>

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          <History className="size-5" />

          Profile change history

        </CardTitle>

        <CardDescription>

          Recent changes to your personal information.

        </CardDescription>

      </CardHeader>


      <CardContent>

        {history.length === 0 ? (

          <div className="rounded-lg border border-dashed py-10 text-center">

            <History className="mx-auto mb-3 size-8 text-muted-foreground" />

            <p className="text-sm font-medium">

              No profile changes recorded

            </p>

            <p className="mt-1 text-xs text-muted-foreground">

              Future name changes will appear here.

            </p>

          </div>

        ) : (

          <div className="space-y-3">

            {history.map((record) => (

              <article

                key={record.id}

                className="space-y-3 rounded-lg border p-4"

              >

                <div className="flex flex-wrap items-center justify-between gap-2">

                  <p className="text-sm font-medium">

                    Full name updated

                  </p>

                  <time

                    dateTime={record.createdAt}

                    className="text-xs text-muted-foreground"

                  >

                    {
                      formatter.format(
                        new Date(
                          record.createdAt
                        )
                      )
                    }

                  </time>

                </div>


                <div className="flex flex-wrap items-center gap-3 text-sm">

                  <span className="break-all text-muted-foreground">

                    {record.previousFullName}

                  </span>

                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />

                  <span className="break-all font-medium">

                    {record.newFullName}

                  </span>

                </div>

              </article>

            ))}

          </div>

        )}

      </CardContent>

    </Card>

  );
}