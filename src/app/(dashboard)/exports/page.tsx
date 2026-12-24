import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  getCurrentAdmin,
} from "@/features/auth/services/auth.service";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

import {
  ExportCentre,
} from "@/features/exports/components/export-centre";

import {
  redirect,
} from "next/navigation";


export default async function ExportsPage() {
  await requirePermission(
    PERMISSIONS.EXPORTS_VIEW
  );

  const admin =
    await getCurrentAdmin();

  if (!admin) {
    redirect("/login");
  }

  const canCreate =
    hasPermission(
      admin.role,
      PERMISSIONS.EXPORTS_CREATE
    );

  const canExportNationally =
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN";

  const scopeKey = [
    admin.id,
    admin.role,
    admin.stateUuid ?? "national",
  ].join(":");

  return (
    <ExportCentre
      key={scopeKey}
      scopeKey={scopeKey}
      canCreate={canCreate}
      canExportNationally={
        canExportNationally
      }
    />
  );
}