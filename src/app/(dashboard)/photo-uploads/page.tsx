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

import {
  createClient,
} from "@/lib/supabase/server";

import { z } from "zod";

export const metadata: Metadata = {
  title: "Passport Photo Management",
};

interface PageProps {
  searchParams: Promise<{
    participant?: string | string[];

    importJobId?: string | string[];
  }>;
}

export default async function Page({
  searchParams,
}: PageProps) {
  await requirePermission(
    PERMISSIONS.PHOTOS_VIEW
  );

  const [params, options] =
    await Promise.all([
      searchParams,

      getBulkJobOptions("photos"),
    ]);

  const participantId =
    typeof params.participant === "string"
      ? params.participant
      : "";

  let initialImportJobId = "";

  let initialStateId = "";

  const parsedJobId = z
    .string()
    .uuid()
    .safeParse(params.importJobId);

  if (
    parsedJobId.success &&
    options.currentEdition
  ) {
    const supabase =
      await createClient();

    const {
      data: job,
    } = await supabase
      .from("import_jobs")
      .select("id, state_id")
      .eq("id", parsedJobId.data)
      .eq(
        "edition_id",
        options.currentEdition.id
      )
      .in("status", [
        "COMPLETED",
        "PARTIALLY_COMPLETED",
      ])
      .maybeSingle();

    if (
      job &&
      options.states.some(
        (state) =>
          state.id === job.state_id
      )
    ) {
      initialImportJobId = job.id;

      initialStateId = job.state_id;
    }
  }

  return (
    <PhotoManagementPage
      initialParticipantId={participantId}
      initialImportJobId={initialImportJobId}
      initialStateId={initialStateId}
      options={options}
    />
  );
}