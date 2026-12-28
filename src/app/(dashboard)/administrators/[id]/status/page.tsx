import Link from "next/link";

import {
  redirect,
  notFound,
} from "next/navigation";

import {
  ArrowLeft,
  ShieldCheck,
  Settings2,
} from "lucide-react";

import {
  z,
} from "zod";

import {
  requirePermission,
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getAdministratorStatusPageData,
} from "@/features/administrators/services/administrator-status.service";

import {
  AdministratorStatusForm,
} from "@/features/administrators/components/administrator-status-form";

import {
  AdministratorStatusHistory,
} from "@/features/administrators/components/administrator-status-history";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "@/features/administrators/constants/administrator-management.constants";

import type {
  AdministratorStatusPageData,
} from "@/features/administrators/types/administrator-status.types";


interface Props {
  params: Promise<{
    id: string;
  }>;
}


export default async function AdministratorStatusPage({
  params,
}: Props) {

  await requirePermission(
    PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
  );

  const { id } =
    await params;

  if (
    !z.uuid().safeParse(id).success
  ) {
    notFound();
  }

  let data: AdministratorStatusPageData;

  try {

    data =
      await getAdministratorStatusPageData({
        userId: id,
      });

  } catch (error) {

    if (
      error instanceof AuthorizationError
    ) {
      redirect("/administrators");
    }

    throw error;

  }


  const {
    account,
    history,
  } = data;


  const accountActive =
    account.profileActive &&
    account.membershipActive;


  const inconsistentStatus =
    account.profileActive !==
    account.membershipActive;


  return (

    <div className="space-y-6">

      <Link

        href="/administrators"

        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"

      >

        <ArrowLeft className="size-4" />

        Back to administrators

      </Link>


      <div className="space-y-2">

        <h1 className="text-2xl font-bold tracking-tight">

          Administrator Account Status

        </h1>

        <p className="text-sm text-muted-foreground">

          Manage account activation, suspension
          and status change history.

        </p>

      </div>


      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-5">

        <div className="flex items-center gap-4">

          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">

            <ShieldCheck className="size-6 text-primary" />

          </div>

          <div className="space-y-1">

            <h2 className="font-semibold">

              {account.fullName}

            </h2>

            <p className="text-sm text-muted-foreground">

              {
                ADMINISTRATOR_ROLE_LABELS[
                  account.role
                ]
              }

              {" · "}

              {
                account.stateName ??
                "National jurisdiction"
              }

            </p>

            <p className="text-xs text-muted-foreground">

              Status version
              {" "}
              {account.statusVersion}

              {" · "}

              Assignment version
              {" "}
              {account.assignmentVersion}

            </p>

          </div>

        </div>


        <div className="flex flex-wrap items-center gap-3">

          <span

            className={

              accountActive

                ? "rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600"

                : "rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"

            }

          >

            {
              inconsistentStatus

                ? "Requires review"

                : accountActive

                  ? "Active"

                  : account.hasUnresolvedInvitation

                    ? "Invitation unresolved"

                    : "Inactive"
            }

          </span>


          <Link

            href={
              `/administrators/${account.userId}/assignment`
            }

            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium hover:bg-muted"

          >

            <Settings2 className="size-4" />

            Manage assignment

          </Link>

        </div>

      </div>


      <div className="grid items-start gap-6 xl:grid-cols-2">

        <AdministratorStatusForm

          key={
            [
              account.userId,
              account.statusVersion,
              account.assignmentVersion,
              account.profileActive,
              account.membershipActive,
              account.hasUnresolvedInvitation,
              account.canActivate,
            ].join(":")
          }

          account={account}

        />

        <AdministratorStatusHistory
          history={history}
        />

      </div>

    </div>

  );
}