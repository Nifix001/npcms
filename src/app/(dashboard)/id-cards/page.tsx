import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeIdCardAccess,
} from "@/features/id-cards/services/id-card-authorization.service";

import {
  IdCardDashboard,
} from "@/features/id-cards/components/id-card-dashboard";

export default async function IdCardsPage() {
  await requirePermission(
    PERMISSIONS.ID_CARDS_VIEW
  );

  const access =
    await authorizeIdCardAccess(
      "VIEW"
    );

  const scopeKey = [
    access.adminId,

    access.role,

    access.stateId ??
      "national",
  ].join(":");

  return (
    <IdCardDashboard
      access={{
        scopeKey,

        stateId:
          access.role === "STATE_ADMIN"
            ? access.stateId
            : null,

        canGenerate:
          access.canGenerate,

        canAccessNationally:
          access.canAccessNationally,
      }}
    />
  );
}