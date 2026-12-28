import type {
  ReactNode,
} from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  AdministratorManagementNavigation,
} from "@/features/administrators/components/administrator-management-navigation";

interface AdministratorLayoutProps {
  children: ReactNode;
}

export default async function AdministratorLayout({
  children,
}: AdministratorLayoutProps) {

  const admin = await requirePermission(
    PERMISSIONS.ADMINISTRATORS_VIEW
  );

  return (

    <section className="space-y-6">

      <AdministratorManagementNavigation
        role={admin.role}
      />

      {children}

    </section>

  );
}