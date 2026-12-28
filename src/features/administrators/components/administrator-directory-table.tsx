import Link from "next/link";

import {
  ShieldCheck,
  ShieldOff,
  Settings2,
  Users,
  Mail,
  LockKeyhole,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import {
  ADMINISTRATOR_DIRECTORY_STATUS_LABELS,
  ADMINISTRATOR_DIRECTORY_STATUS_STYLES,
  ADMINISTRATOR_DIRECTORY_INVITATION_LABELS,
} from "../constants/administrator-directory.constants";

import type {
  AdministratorDirectoryItem,
} from "../types/administrator-directory.types";


interface Props {

  administrators: AdministratorDirectoryItem[];

  actorId: string;

  filteredTotal: number;

}


const dateFormatter =
  new Intl.DateTimeFormat(

    "en-GB",

    {
      dateStyle: "medium",

      timeZone: "Africa/Lagos",
    }

  );


function getInitials(
  fullName: string
): string {

  return fullName

    .trim()

    .split(/\s+/)

    .slice(0, 2)

    .map(
      (name) =>
        name.charAt(0).toUpperCase()
    )

    .join("");

}


function AdministratorStatus({
  administrator,
}: {
  administrator: AdministratorDirectoryItem;
}) {

  return (

    <div className="space-y-1">

      <span
        className={
          `inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${ADMINISTRATOR_DIRECTORY_STATUS_STYLES[administrator.status]}`
        }
      >

        {
          ADMINISTRATOR_DIRECTORY_STATUS_LABELS[
            administrator.status
          ]
        }

      </span>

      {administrator.invitationStatus && (

        <p className="text-xs text-muted-foreground">

          {
            ADMINISTRATOR_DIRECTORY_INVITATION_LABELS[
              administrator.invitationStatus
            ]
          }

        </p>

      )}

    </div>

  );

}


function AdministratorActions({
  administrator,
  actorId,
}: {
  administrator: AdministratorDirectoryItem;
  actorId: string;
}) {

  if (
    administrator.userId === actorId
  ) {

    return (

      <span className="text-xs text-muted-foreground">

        Your account

      </span>

    );

  }


  if (
    administrator.role === "SUPER_ADMIN"
  ) {

    return (

      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">

        <LockKeyhole className="size-3.5" />

        Protected

      </span>

    );

  }


  if (!administrator.canManage) {

    return (

      <span className="text-xs text-muted-foreground">

        Read only

      </span>

    );

  }


  const accountActive =
    administrator.profileActive &&
    administrator.membershipActive;


  return (

    <div className="flex flex-wrap items-center justify-end gap-2">

      <Link

        href={
          `/administrators/${administrator.userId}/assignment`
        }

        className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"

      >

        <Settings2 className="size-3.5" />

        Manage assignment

      </Link>


      {administrator.hasUnresolvedInvitation ? (

        <span className="text-xs text-muted-foreground">

          Invitation unresolved

        </span>

      ) : (

        <Link

          href={
            `/administrators/${administrator.userId}/status`
          }

          className={

            accountActive

              ? "inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-destructive/30 px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"

              : "inline-flex min-h-9 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"

          }

        >

          {accountActive ? (

            <ShieldOff className="size-3.5" />

          ) : (

            <ShieldCheck className="size-3.5" />

          )}

          {
            accountActive

              ? "Deactivate"

              : "Manage status"
          }

        </Link>

      )}

    </div>

  );
}


export function AdministratorDirectoryTable({
  administrators,
  actorId,
  filteredTotal,
}: Props) {

  return (

    <Card className="overflow-hidden">

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          <Users className="size-5" />

          Administrator directory

        </CardTitle>

        <CardDescription>

          {
            filteredTotal.toLocaleString(
              "en-NG"
            )
          }

          {" matching administrator"}

          {
            filteredTotal === 1
              ? ""
              : "s"
          }

        </CardDescription>

      </CardHeader>


      <CardContent className="p-0">

        {administrators.length === 0 ? (

          <div className="px-6 py-16 text-center">

            <Users className="mx-auto mb-4 size-10 text-muted-foreground" />

            <p className="font-medium">

              No administrators found

            </p>

            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">

              No administrator accounts match your
              current filters and permitted jurisdiction.

            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-250 text-left text-sm">

              <thead className="border-y bg-muted/40">

                <tr>

                  <th
                    scope="col"
                    className="px-5 py-3 font-medium"
                  >
                    Administrator
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 font-medium"
                  >
                    Role
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 font-medium"
                  >
                    Jurisdiction
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 font-medium"
                  >
                    Status
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 font-medium"
                  >
                    Date added
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-3 text-right font-medium"
                  >
                    Actions
                  </th>

                </tr>

              </thead>


              <tbody className="divide-y">

                {
                  administrators.map(
                    (administrator) => (

                      <tr

                        key={
                          administrator.userId
                        }

                        className="transition-colors hover:bg-muted/30"

                      >

                        <td className="px-5 py-4">

                          <div className="flex items-center gap-3">

                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">

                              {
                                getInitials(
                                  administrator.fullName
                                )
                              }

                            </div>

                            <div className="min-w-0 space-y-1">

                              <div className="flex items-center gap-2">

                                <p className="max-w-56 truncate font-medium">

                                  {
                                    administrator.fullName
                                  }

                                </p>

                                {
                                  administrator.userId === actorId && (

                                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">

                                      You

                                    </span>

                                  )
                                }

                              </div>

                              <p className="flex items-center gap-1 text-xs text-muted-foreground">

                                <Mail className="size-3 shrink-0" />

                                <span className="max-w-64 truncate">

                                  {
                                    administrator.email ||
                                    "Email unavailable"
                                  }

                                </span>

                              </p>

                            </div>

                          </div>

                        </td>


                        <td className="px-5 py-4">

                          <div className="flex items-center gap-2">

                            <ShieldCheck className="size-4 shrink-0 text-muted-foreground" />

                            {
                              ADMINISTRATOR_ROLE_LABELS[
                                administrator.role
                              ]
                            }

                          </div>

                        </td>


                        <td className="px-5 py-4">

                          {
                            administrator.stateName ??
                            "National"
                          }

                        </td>


                        <td className="px-5 py-4">

                          <AdministratorStatus
                            administrator={administrator}
                          />

                        </td>


                        <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">

                          <time
                            dateTime={
                              administrator.createdAt
                            }
                          >

                            {
                              dateFormatter.format(

                                new Date(
                                  administrator.createdAt
                                )

                              )
                            }

                          </time>

                        </td>


                        <td className="whitespace-nowrap px-5 py-4 text-right">

                          <AdministratorActions

                            administrator={
                              administrator
                            }

                            actorId={actorId}

                          />

                        </td>

                      </tr>

                    )
                  )
                }

              </tbody>

            </table>

          </div>

        )}

      </CardContent>

    </Card>

  );

}