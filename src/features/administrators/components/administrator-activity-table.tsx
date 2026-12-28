import {
  Activity,
  Mail,
  UserPlus,
  ShieldCheck,
  MapPin,
  UserCheck,
  UserX,
  UserRoundPen,
} from "lucide-react";

import {
  ADMINISTRATOR_ACTIVITY_LABELS,
  type AdministratorActivityType,
} from "../constants/administrator-activity.constants";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import type {
  AdministratorActivityRecord,
} from "../types/administrator-activity.types";


interface Props {
  records:
    AdministratorActivityRecord[];
}


const activityIcons = {

  INVITATION_CREATED:
    Mail,

  INVITATION_STATUS_CHANGED:
    Mail,

  ACCOUNT_CREATED:
    UserPlus,

  ROLE_CHANGED:
    ShieldCheck,

  STATE_REASSIGNED:
    MapPin,

  ACCOUNT_ACTIVATED:
    UserCheck,

  ACCOUNT_DEACTIVATED:
    UserX,

  PROFILE_UPDATED:
    UserRoundPen,

};


const activityStyles:
  Record<AdministratorActivityType, string> = {

    INVITATION_CREATED:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",

    INVITATION_STATUS_CHANGED:
      "bg-violet-500/10 text-violet-600 dark:text-violet-400",

    ACCOUNT_CREATED:
      "bg-green-500/10 text-green-600 dark:text-green-400",

    ROLE_CHANGED:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",

    STATE_REASSIGNED:
      "bg-orange-500/10 text-orange-600 dark:text-orange-400",

    ACCOUNT_ACTIVATED:
      "bg-green-500/10 text-green-600 dark:text-green-400",

    ACCOUNT_DEACTIVATED:
      "bg-red-500/10 text-red-600 dark:text-red-400",

    PROFILE_UPDATED:
      "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",

  };


const dateFormatter =
  new Intl.DateTimeFormat(

    "en-GB",

    {
      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "Africa/Lagos",
    }

  );


function getDetailText(
  record: AdministratorActivityRecord,
  key: string
) {

  const value =
    record.details[key];

  return typeof value === "string"
    ? value
    : null;
}


function getActivityDescription(
  record: AdministratorActivityRecord
) {

  switch (record.activityType) {

    case "INVITATION_CREATED":

      return "Administrator invitation reserved.";


    case "INVITATION_STATUS_CHANGED":

      return `${
        getDetailText(record, "previousStatus") ??
        "Unknown"
      } → ${
        getDetailText(record, "newStatus") ??
        "Unknown"
      }`;


    case "ACCOUNT_CREATED":

      return record.details.membershipActive === true

        ? "Active administrator membership created."

        : "Inactive administrator membership created.";


    case "ROLE_CHANGED":

      return `${
        getDetailText(record, "previousRole") ??
        "Unknown"
      } → ${
        getDetailText(record, "newRole") ??
        "Unknown"
      }`;


    case "STATE_REASSIGNED":

      return `${
        record.previousTargetStateName ??
        "No assigned state"
      } → ${
        record.targetStateName ??
        "No assigned state"
      }`;


    case "ACCOUNT_ACTIVATED":

      return getDetailText(record, "scope") === "PROFILE"

        ? "Administrator profile activated."

        : "Administrator membership activated.";


    case "ACCOUNT_DEACTIVATED":

      return getDetailText(record, "scope") === "PROFILE"

        ? "Administrator profile deactivated."

        : "Administrator membership deactivated.";


    case "PROFILE_UPDATED":

      return "Administrator full name updated.";

  }
}


export function AdministratorActivityTable({
  records,
}: Props) {

  if (records.length === 0) {

    return (

      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">

        <div className="flex size-14 items-center justify-center rounded-full bg-muted">

          <Activity className="size-6 text-muted-foreground" />

        </div>

        <h3 className="font-medium">

          No activity records found

        </h3>

        <p className="max-w-sm text-sm text-muted-foreground">

          Administrative events will appear here
          as they occur. Try adjusting your filters.

        </p>

      </div>

    );

  }


  return (

    <div className="overflow-x-auto">

      <table className="w-full min-w-225 text-left text-sm">

        <thead className="border-b bg-muted/40">

          <tr>

            <th className="px-4 py-3 font-medium">

              Activity

            </th>

            <th className="px-4 py-3 font-medium">

              Performed by

            </th>

            <th className="px-4 py-3 font-medium">

              Affected account

            </th>

            <th className="px-4 py-3 font-medium">

              Jurisdiction

            </th>

            <th className="px-4 py-3 font-medium">

              Date and time

            </th>

          </tr>

        </thead>


        <tbody className="divide-y">

          {records.map((record) => {

            const Icon =
              activityIcons[
                record.activityType
              ];

            return (

              <tr
                key={record.id}
                className="align-top transition-colors hover:bg-muted/30"
              >

                <td className="px-4 py-4">

                  <div className="flex items-start gap-3">

                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                        activityStyles[
                          record.activityType
                        ]
                      }`}
                    >

                      <Icon className="size-4" />

                    </div>

                    <div className="space-y-1">

                      <p className="font-medium">

                        {
                          ADMINISTRATOR_ACTIVITY_LABELS[
                            record.activityType
                          ]
                        }

                      </p>

                      <p className="max-w-xs wrap-break-word text-xs text-muted-foreground">

                        {
                          getActivityDescription(
                            record
                          )
                        }

                      </p>

                    </div>

                  </div>

                </td>


                <td className="px-4 py-4">

                  <p className="font-medium">

                    {
                      record.actorName ??
                      "Unattributed actor"
                    }

                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">

                    {

                      record.actorRole

                        ? ADMINISTRATOR_ROLE_LABELS[
                            record.actorRole
                          ]

                        : "Role unavailable"

                    }

                  </p>

                </td>


                <td className="px-4 py-4">

                  <p className="font-medium">

                    {
                      record.targetName ??
                      "Account unavailable"
                    }

                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">

                    {

                      record.targetRole

                        ? ADMINISTRATOR_ROLE_LABELS[
                            record.targetRole
                          ]

                        : "Role unavailable"

                    }

                  </p>

                </td>


                <td className="px-4 py-4">

                  {

                    record.targetStateName ??

                    (

                      record.targetRole === "STATE_ADMIN"

                        ? "State unavailable"

                        : record.targetRole

                          ? "National"

                          : "Unavailable"

                    )

                  }

                </td>


                <td className="whitespace-nowrap px-4 py-4">

                  <time dateTime={record.createdAt}>

                    {
                      dateFormatter.format(
                        new Date(record.createdAt)
                      )
                    }

                  </time>

                  <p className="mt-1 text-xs text-muted-foreground">

                    WAT

                  </p>

                </td>

              </tr>

            );

          })}

        </tbody>

      </table>

    </div>

  );
}