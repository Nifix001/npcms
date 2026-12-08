import type { ReactNode } from "react";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export default async function ParticipantsLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePermission(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  return <>{children}</>;
}