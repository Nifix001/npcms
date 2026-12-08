import type { ReactNode } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export default async function PhotoUploadsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission(
    PERMISSIONS.PHOTOS_VIEW
  );

  return <>{children}</>;
}