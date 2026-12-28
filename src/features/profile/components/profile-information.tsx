import {
  Mail,
  ShieldCheck,
  MapPin,
  CalendarDays,
  Clock,
  UserRound,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "@/features/administrators/constants/administrator-management.constants";

import type {
  AdministratorPersonalProfile,
} from "../types/profile.types";


interface Props {
  profile: AdministratorPersonalProfile;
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


function formatDate(value: string | null) {

  return value
    ? formatter.format(new Date(value))
    : "Not available";

}


export function ProfileInformation({
  profile,
}: Props) {

  const initials =
    profile.fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(
        (name) =>
          name.charAt(0).toUpperCase()
      )
      .join("");


  const information = [

    {
      label: "Email address",
      value: profile.email,
      icon: Mail,
    },

    {
      label: "Administrator role",
      value:
        ADMINISTRATOR_ROLE_LABELS[
          profile.role
        ],
      icon: ShieldCheck,
    },

    {
      label: "Assigned jurisdiction",
      value:
        profile.stateName ??
        "National jurisdiction",
      icon: MapPin,
    },

    {
      label: "Account created",
      value:
        formatDate(profile.createdAt),
      icon: CalendarDays,
    },

    {
      label: "Last sign-in",
      value:
        formatDate(profile.lastSignInAt),
      icon: Clock,
    },

  ];


  return (

    <Card>

      <CardHeader>

        <CardTitle className="flex items-center gap-2">

          <UserRound className="size-5" />

          Account information

        </CardTitle>

      </CardHeader>


      <CardContent className="space-y-6">

        <div className="flex flex-col items-center gap-3 border-b pb-6 text-center">

          <div className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary">

            {initials}

          </div>

          <div>

            <h2 className="text-lg font-semibold">

              {profile.fullName}

            </h2>

            <p className="text-sm text-muted-foreground">

              {
                ADMINISTRATOR_ROLE_LABELS[
                  profile.role
                ]
              }

            </p>

          </div>


          <div className="flex flex-wrap justify-center gap-2">

            <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600">

              Active account

            </span>

            {profile.emailConfirmed && (

              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">

                Email verified

              </span>

            )}

          </div>

        </div>


        <div className="space-y-5">

          {information.map((item) => (

            <div
              key={item.label}
              className="flex items-start gap-3"
            >

              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">

                <item.icon className="size-4 text-muted-foreground" />

              </div>

              <div className="min-w-0 space-y-1">

                <p className="text-xs text-muted-foreground">

                  {item.label}

                </p>

                <p className="break-all text-sm font-medium">

                  {item.value}

                </p>

              </div>

            </div>

          ))}

        </div>


        <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">

          Your administrator role, assigned state,
          email address and account status cannot
          be modified through this profile page.

        </div>

      </CardContent>

    </Card>

  );
}