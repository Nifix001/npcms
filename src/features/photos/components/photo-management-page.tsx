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

import {
  useNPCMSStore,
} from "@/stores/npcms-store";

import { useAdmin } from "@/providers/admin-provider";

import {
  usePhotoManagementSummary,
} from "../hooks/use-photo-management-participants";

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

interface PhotoManagementPageProps {
  initialParticipantId?: string;
}

export function PhotoManagementPage({
  initialParticipantId = "",
}: PhotoManagementPageProps) {
  const { admin, isNationalAdmin } = useAdmin();

  const { data: summary } = usePhotoManagementSummary();

  const jobs = useNPCMSStore(
    (state) => state.photoUploadJobs
  );

  const [tab, setTab] = useState(
    initialParticipantId ? "individual" : "gallery"
  );

  const [
    selectedParticipantId,
    setSelectedParticipantId,
  ] = useState(initialParticipantId);

  const uploadJobs = jobs.filter(
    (job) =>
      isNationalAdmin ||
      job.stateId === admin.stateId
  );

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
          title="Upload Batches"
          value={uploadJobs.length}
          description="Individual and bulk upload attempts"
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

      <PhotoUploadHistory />
    </div>
  );
}
