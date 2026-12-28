import Link from "next/link";


import {
  UserPlus,
  ShieldCheck,
  History,
  MapPin,
} from "lucide-react";

import {
  getAdministratorDirectory,
} from "@/features/administrators/services/administrator-directory.service";

import {
  parseAdministratorDirectorySearchParams,
} from "@/features/administrators/utils/administrator-directory-query";

import {
  AdministratorDirectoryStatistics,
} from "@/features/administrators/components/administrator-directory-statistics";

import {
  AdministratorDirectoryFilters,
} from "@/features/administrators/components/administrator-directory-filters";

import {
  AdministratorDirectoryTable,
} from "@/features/administrators/components/administrator-directory-table";

import {
  AdministratorDirectoryPagination,
} from "@/features/administrators/components/administrator-directory-pagination";

import type {
  AdministratorDirectorySearchParams,
} from "@/features/administrators/types/administrator-directory.types";

import {
  AdministratorSecurityNotice,
} from "@/features/administrators/components/administrator-security-notice";

import { requirePermission } from "@/features/authorization/services/authorization.service";

import { PERMISSIONS } from "@/features/authorization/constants/permissions";

import { Button } from "@/components/ui/button";


interface Props {

  searchParams:
  Promise<AdministratorDirectorySearchParams>;

}


export default async function AdministratorsPage({
  searchParams,
}: Props) {

  // All request-dependent operations must
  // remain inside the page component.

  const params =
    await searchParams;

  const requestedFilters =
    parseAdministratorDirectorySearchParams(
      params
    );

  const directory =
    await getAdministratorDirectory(
      requestedFilters
    );


  const {
    access,
    administrators,
    summary,
    pagination,
    states,
    filters,
  } = directory;


  const assignedState =
    states.find(

      (state) =>
        state.id === access.stateId

    );


  const jurisdiction =
    access.canViewNationally

      ? "National jurisdiction"

      : assignedState?.name ??
      "Assigned state";

  const currentAdmin = await requirePermission(
    PERMISSIONS.ADMINISTRATORS_VIEW
  );


  return (

    <div className="space-y-6">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

        <div className="space-y-2">

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">

            Administrators

          </h1>

          <p className="text-sm text-muted-foreground">

            View administrator accounts, manage
            assignments and monitor account access.

          </p>

          <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">

            <MapPin className="size-3.5" />

            {jurisdiction}

          </div>

        </div>


        {access.canManageStateAdministrators && (

          <Link

            href="/administrators/invite"

            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"

          >

            <UserPlus className="size-4" />

            Invite Administrator

          </Link>

        )}


        <Link href="/administrators/activity">

          <Button variant="outline">

            <History className="mr-2 size-4" />

            Activity history

          </Button>

        </Link>

      </div>


      <AdministratorDirectoryStatistics
        summary={summary}
      />


      {access.canViewNationally && (

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border bg-card p-4 text-sm">

          <div className="flex items-center gap-2">

            <ShieldCheck className="size-4 text-muted-foreground" />

            <span className="font-medium">
              Role distribution
            </span>

          </div>

          <div className="flex items-center gap-2">

            <span className="text-muted-foreground">

              Super administrators:

            </span>

            <span className="font-semibold tabular-nums">

              {summary.superAdmins}

            </span>

          </div>

          <div className="flex items-center gap-2">

            <span className="text-muted-foreground">

              National administrators:

            </span>

            <span className="font-semibold tabular-nums">

              {summary.nationalAdmins}

            </span>

          </div>

          <div className="flex items-center gap-2">

            <span className="text-muted-foreground">

              State administrators:

            </span>

            <span className="font-semibold tabular-nums">

              {summary.stateAdmins}

            </span>

          </div>

        </div>

      )}


      {!access.canManageStateAdministrators && (

        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">

          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" />

          <div className="space-y-1">

            <p className="text-sm font-medium">

              Read-only administrator access

            </p>

            <p className="text-xs text-muted-foreground">

              You can view administrators within
              your permitted jurisdiction. Account
              management is restricted to authorized
              national and super administrators.

            </p>

          </div>

        </div>

      )}


      <AdministratorDirectoryFilters

        key={
          JSON.stringify(filters)
        }

        filters={filters}

        states={states}

        access={access}

      />


      <AdministratorDirectoryTable

        administrators={administrators}

        actorId={access.actorId}

        filteredTotal={
          pagination.total
        }

      />


      <AdministratorDirectoryPagination

        filters={filters}

        pagination={pagination}

      />

      <AdministratorSecurityNotice
        role={currentAdmin.role}
        stateName={currentAdmin.stateName}
      />
    </div>

  );

}