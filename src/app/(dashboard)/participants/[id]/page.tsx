import {
  ParticipantDetails,
} from "@/features/participants/components/participant-details";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({
  params,
}: PageProps) {
  const { id } = await params;

  const admin = await requireAdmin();

  const canGenerateIdCards = hasPermission(
    admin.role,
    PERMISSIONS.ID_CARDS_GENERATE
  );

  const idCardScopeKey = [
    admin.id,
    admin.role,
    admin.stateUuid ?? "national",
  ].join(":");

  return (
    <ParticipantDetails
      id={id}
      canGenerateIdCards={canGenerateIdCards}
      idCardScopeKey={idCardScopeKey}
    />
  );
}