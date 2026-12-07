
import type { Metadata } from "next";

import {
  PhotoManagementPage,
} from "@/features/photos/components/photo-management-page";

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
  const params = await searchParams;

  const participantId =
    typeof params.participant === "string"
      ? params.participant
      : "";

  return (
    <PhotoManagementPage
      initialParticipantId={participantId}
    />
  );
}
