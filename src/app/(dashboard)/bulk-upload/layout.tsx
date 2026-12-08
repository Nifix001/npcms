import type { ReactNode } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export default async function BulkUploadLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission(
    PERMISSIONS.IMPORTS_VIEW
  );

  return <>{children}</>;
}