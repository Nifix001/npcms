import Link from "next/link";

import {
  ArrowLeft,
} from "lucide-react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getAdministratorInvitationOptions,
} from "@/features/administrators/services/administrator-invitation-options.service";

import {
  AdministratorInvitationForm,
} from "@/features/administrators/components/administrator-invitation-form";

export default async function InviteAdministratorPage() {
  await requirePermission(
    PERMISSIONS.ADMINISTRATORS_MANAGE_STATE
  );

  const options =
    await getAdministratorInvitationOptions();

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
          Invite Administrator
        </h1>

        <p className="text-sm text-muted-foreground">
          Create a secure administrator invitation
          and assign access permissions.
        </p>
      </div>

      <div className="max-w-2xl">
        <AdministratorInvitationForm
          options={options}
        />
      </div>
    </div>
  );
}