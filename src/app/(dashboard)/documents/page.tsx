import type {
  Metadata,
} from "next";

import {
  DocumentsPage,
} from "@/features/documents/components/documents-page";

export const metadata: Metadata = {
  title: "Documents Management",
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
    <DocumentsPage
      initialParticipantId={participantId}
    />
  );
}
