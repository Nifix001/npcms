import type { ReactNode } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export default async function ExportsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission(
    PERMISSIONS.EXPORTS_VIEW
  );

  return <>{children}</>;
}