import Link from "next/link";

import {
  redirect,
  notFound,
} from "next/navigation";

import {
  ArrowLeft,
  ShieldCheck,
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
  getAdministratorAssignmentPageData,
} from "@/features/administrators/services/administrator-assignment.service";

import {
  AdministratorAssignmentForm,
} from "@/features/administrators/components/administrator-assignment-form";

import {
  AdministratorAssignmentHistory,
} from "@/features/administrators/components/administrator-assignment-history";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "@/features/administrators/constants/administrator-management.constants";

import type {
  AdministratorAssignmentPageData,
} from "@/features/administrators/types/administrator-assignment.types";


interface Props {
  params: Promise<{
    id: string;
  }>;
}


export default async function AdministratorAssignmentPage({
  params,
}: Props) {
  await requirePermission(
    PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
  );

  const { id } = await params;

  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  let data: AdministratorAssignmentPageData;

  try {
    data =
      await getAdministratorAssignmentPageData({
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
    assignment,
    options,
    history,
  } = data;

  const accountActive =
    assignment.profileActive &&
    assignment.membershipActive;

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
          Administrator Assignment
        </h1>

        <p className="text-sm text-muted-foreground">
          Manage administrator roles, state
          jurisdictions and assignment history.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-5">
        <div className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="size-6 text-primary" />
          </div>

          <div className="space-y-1">
            <h2 className="font-semibold">
              {assignment.fullName}
            </h2>

            <p className="text-sm text-muted-foreground">
              {
                ADMINISTRATOR_ROLE_LABELS[
                  assignment.role
                ]
              }

              {" · "}

              {
                assignment.stateName ??
                "National jurisdiction"
              }
            </p>

            <p className="text-xs text-muted-foreground">
              Assignment version
              {" "}
              {assignment.assignmentVersion}
            </p>
          </div>
        </div>

        <span
          className={
            accountActive
              ? "rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600"
              : "rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground"
          }
        >
          {accountActive
            ? "Active"
            : "Inactive"}
        </span>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <AdministratorAssignmentForm
          key={
            `${assignment.userId}:${assignment.assignmentVersion}`
          }
          assignment={assignment}
          options={options}
        />

        <AdministratorAssignmentHistory
          history={history}
        />
      </div>
    </div>
  );
}