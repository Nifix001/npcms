import Link from "next/link";

import {
  ArrowLeft,
  History,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getAdministratorActivity,
} from "@/features/administrators/services/administrator-activity.service";

import {
  AdministratorActivityDashboard,
} from "@/features/administrators/components/administrator-activity-dashboard";


export default async function AdministratorActivityPage() {

  const admin =
    await requirePermission(
      PERMISSIONS.PROFILE_VIEW
    );

  const initialData =
    await getAdministratorActivity({});

  const scopeLabel =

    admin.role === "SUPER_ADMIN"

      ? "All administrator activity"

      : admin.role === "NATIONAL_ADMIN"

        ? "State administrator and personal activity"

        : "Your personal administrator activity";


  return (

    <div className="space-y-6">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="space-y-2">

          <div className="flex items-center gap-3">

            <History className="size-7 text-primary" />

            <h1 className="text-2xl font-bold tracking-tight">

              Administrator Activity

            </h1>

          </div>

          <p className="text-sm text-muted-foreground">

            Review administrator account changes,
            invitations and management activity.

          </p>

        </div>


        <Link
          href={
            admin.role === "STATE_ADMIN"
              ? "/profile"
              : "/administrators"
          }
        >

          <Button variant="outline">

            <ArrowLeft className="mr-2 size-4" />

            {

              admin.role === "STATE_ADMIN"

                ? "Back to profile"

                : "Administrators"

            }

          </Button>

        </Link>

      </div>


      <AdministratorActivityDashboard

        initialData={initialData}

        scopeLabel={scopeLabel}

      />

    </div>

  );
}