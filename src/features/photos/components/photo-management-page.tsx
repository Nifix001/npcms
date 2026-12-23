"use client";

import { useState } from "react";

import {
  Users,
  ImageIcon,
  ImageOff,
  Files,
} from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import { useAdmin } from "@/providers/admin-provider";

import {
  usePhotoManagementSummary,
} from "../hooks/use-photo-management-participants";

import {
  PhotoUploadJobHistory,
} from "@/features/bulk-management/components/photo-upload-job-history";

import {
  usePhotoUploadJobs,
} from "@/features/bulk-management/hooks/use-photo-upload-jobs";

import type {
  BulkJobOptions,
} from "@/features/bulk-management/types/bulk-job-options.types";

import {
  IndividualPhotoUpload,
} from "./individual-photo-upload";

import {
  BulkPhotoUpload,
} from "./bulk-photo-upload";

import {
  PhotoGallery,
} from "./photo-gallery";

import {
  PhotoUploadHistory,
} from "./photo-upload-history";

import {
  PhotoSelectionPanel,
} from "@/features/bulk-management/components/photo-selection-panel";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

interface PhotoManagementPageProps {
  initialParticipantId?: string;
  options: BulkJobOptions;
  initialImportJobId?: string;
  initialStateId?: string;
}

export function PhotoManagementPage({
  initialParticipantId = "",
  options,
  initialImportJobId = "",
  initialStateId = "",
}: PhotoManagementPageProps) {
  const { admin, isNationalAdmin } = useAdmin();

  const {
    data: databaseJobs,
    isPending: jobsPending,
    isError: jobsError,
  } = usePhotoUploadJobs(admin.id);

  const { data: summary } = usePhotoManagementSummary();


  const [tab, setTab] = useState(
    initialParticipantId ? "individual" : "gallery"
  );

  const [
    selectedParticipantId,
    setSelectedParticipantId,
  ] = useState(initialParticipantId);

  function openIndividualUpload(participantId: string) {
    setSelectedParticipantId(participantId);
    setTab("individual");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Passport Photo Management
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Upload, review and manage participant passport photographs.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Participants"
          value={summary?.totalParticipants ?? 0}
          description="Registered participants in the active edition"
          icon={Users}
          variant="blue"
        />

        <StatCard
          title="Photo References Saved"
          value={summary?.withPhotos ?? 0}
          description="Participants with current stored photographs"
          icon={ImageIcon}
          variant="green"
        />

        <StatCard
          title="Missing Photo References"
          value={summary?.missingPhotos ?? 0}
          description="Participants requiring photo upload"
          icon={ImageOff}
          variant="amber"
        />

        <StatCard
          title="Secure Bulk Jobs"
          value={databaseJobs?.total ?? 0}
          description={
            jobsPending
              ? "Loading upload batches..."
              : jobsError
                ? "Upload count unavailable"
                : "Database-backed bulk upload jobs"
          }
          icon={Files}
          variant="purple"
        />
      </div>

      <div className="rounded-lg border bg-muted/30 p-4 text-sm">
        {isNationalAdmin
          ? "You can manage passport photographs across all jurisdictions."
          : `You can only manage participants assigned to ${admin.stateName}.`}
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="space-y-5"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 sm:w-fit">
          <TabsTrigger value="gallery">
            Photo Gallery
          </TabsTrigger>

          <TabsTrigger value="individual">
            Individual Upload
          </TabsTrigger>

          <TabsTrigger value="bulk">
            Bulk ZIP Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gallery">
          <PhotoGallery onUpload={openIndividualUpload} />
        </TabsContent>

        <TabsContent value="individual">
          <IndividualPhotoUpload
            key={selectedParticipantId}
            initialParticipantId={selectedParticipantId}
          />
        </TabsContent>

        <TabsContent value="bulk">
          <BulkPhotoUpload />
        </TabsContent>
      </Tabs>

      <PhotoSelectionPanel
        key={`${admin.id}:${admin.stateUuid ?? "national"}`}
        canUpload={hasPermission(
          admin.role,
          PERMISSIONS.PHOTOS_UPLOAD
        )}
        options={options}
        initialImportJobId={initialImportJobId}
        initialStateId={initialStateId}
      />
      <PhotoUploadJobHistory
        states={options.states}
        editions={options.editions}
      />

      <PhotoUploadHistory />
    </div>
  );
}
