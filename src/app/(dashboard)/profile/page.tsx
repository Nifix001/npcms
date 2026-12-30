import Link from "next/link";

import { History } from "lucide-react";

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
  getAdministratorProfilePageData,
} from "@/features/profile/services/profile.service";

import {
  ProfileInformation,
} from "@/features/profile/components/profile-information";

import {
  EditProfileForm,
} from "@/features/profile/components/edit-profile-form";

import {
  ChangePasswordForm,
} from "@/features/profile/components/change-password-form";

import {
  ProfileChangeHistory,
} from "@/features/profile/components/profile-change-history";

import {
  AdministratorManagementNavigation,
} from "@/features/administrators/components/administrator-management-navigation";

import {
  AdministratorPreferences,
} from "@/features/settings/components/administrator-preferences";

export default async function ProfilePage() {

  await requirePermission(
    PERMISSIONS.PROFILE_VIEW
  );

  const {
    profile,
    history,
  } =
    await getAdministratorProfilePageData();

  const currentAdmin = await requirePermission(
    PERMISSIONS.PROFILE_VIEW
  );


  return (

    <div className="space-y-6">

      <div className="space-y-2">

        <h1 className="text-2xl font-bold tracking-tight">

          My Profile

        </h1>
        <Link href="/administrators/activity">

          <Button variant="outline">

            <History className="mr-2 size-4" />

            Account activity

          </Button>

        </Link>
        <p className="text-sm text-muted-foreground">

          Manage your personal information
          and administrator account security.

        </p>

      </div>


      <div className="grid items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">

        <ProfileInformation
          profile={profile}
        />


        <div className="min-w-0 space-y-6">

          <EditProfileForm

            key={
              `${profile.userId}:${profile.fullName}`
            }

            fullName={profile.fullName}

          />

          <ChangePasswordForm />

          <ProfileChangeHistory
            history={history}
          />

          <AdministratorManagementNavigation
            role={currentAdmin.role}
          />

          <AdministratorPreferences />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div>
              <h2 className="text-sm font-semibold">
                Personal preference history
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Review changes made to your saved
                appearance and workspace preferences.
              </p>
            </div>

            <Link
              href="/settings/history"
              className="inline-flex h-9 items-center rounded-md border px-4 text-sm font-medium hover:bg-muted"
            >
              View change history
            </Link>
          </div>
        </div>

      </div>

    </div>

  );
}