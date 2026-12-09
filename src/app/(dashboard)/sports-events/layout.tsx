
import type { ReactNode } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export default async function SportsEventsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission(PERMISSIONS.SPORTS_VIEW);

  return <>{children}</>;
}
