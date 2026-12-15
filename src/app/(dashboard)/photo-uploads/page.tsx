
import type { Metadata } from "next";

import {
  PhotoManagementPage,
} from "@/features/photos/components/photo-management-page";

import {
  getBulkJobOptions,
} from "@/features/bulk-management/services/bulk-job-options.service";

import {
  requirePermission,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

export const metadata: Metadata = {
  title: "Passport Photo Management",
};

interface PageProps {
  searchParams: Promise<{
    participant?: string | string[];
  }>;
}

export default async function Page({
  searchParams,
}: PageProps) {
  await requirePermission(
    PERMISSIONS.PHOTOS_VIEW
  );

  const [params, options] = await Promise.all([
    searchParams,
    getBulkJobOptions("photos"),
  ]);

  const participantId =
    typeof params.participant === "string"
      ? params.participant
      : "";

  return (
    <PhotoManagementPage
      initialParticipantId={participantId}
      options={options}
    />
  );
}
