"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ImagePlus,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { useAdmin } from "@/providers/admin-provider";
import { useStates } from "@/features/states/hooks/use-states";
import { useDebounce } from "@/hooks/use-debounce";

import {
  useParticipantPhoto,
} from "../hooks/use-participant-photo";

import {
  usePhotoManagementParticipants,
} from "../hooks/use-photo-management-participants";

import type {
  PhotoManagementParticipant,
  PhotoAvailabilityFilter,
} from "../types/photo-management.types";

const PAGE_SIZE = 12;

function getName(participant: PhotoManagementParticipant) {
  return [
    participant.surname,
    participant.firstName,
    participant.otherNames,
  ].filter(Boolean).join(" ");
}

function GalleryCard({
  participant,
  onUpload,
}: {
  participant: PhotoManagementParticipant;
  onUpload: (id: string) => void;
}) {
  const { url, loading } = useParticipantPhoto(
    participant.passportPhoto,
    participant.id
  );

  return (
    <Card className="overflow-hidden shadow-none">
      <CardContent className="space-y-3 p-4">
        <div className="relative aspect-3/4 overflow-hidden rounded-lg border bg-muted">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Loading photograph...
            </div>
          ) : url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={`Passport photograph of ${getName(participant)}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No photograph
            </div>
          )}
        </div>

        <div>
          <p className="truncate font-semibold">
            {getName(participant)}
          </p>

          <p className="break-all text-xs text-muted-foreground">
            {participant.registrationId}
          </p>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p>{participant.schoolName}</p>
          <p>{participant.stateName}</p>
        </div>

        <Badge
          variant="outline"
          className={
            participant.passportPhoto
              ? "bg-emerald-500/10 text-emerald-600"
              : "bg-amber-500/10 text-amber-600"
          }
        >
          {loading
            ? "Loading"
            : participant.passportPhoto
              ? "Photo Available"
              : "Photo Missing"}
        </Badge>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => onUpload(participant.id)}
        >
          <ImagePlus className="mr-2 size-4" />
          {participant.passportPhoto ? "Replace Photo" : "Upload Photo"}
        </Button>

        <Link
          href={`/participants/${participant.id}`}
          className="flex w-full items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
        >
          <ExternalLink className="mr-2 size-4" />
          View Participant
        </Link>
      </CardContent>
    </Card>
  );
}

interface PhotoGalleryProps {
  onUpload: (participantId: string) => void;
}

export function PhotoGallery({
  onUpload,
}: PhotoGalleryProps) {
  const { isNationalAdmin } = useAdmin();
  const { data: states = [] } = useStates();

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");

  const [photoFilter, setPhotoFilter] =
    useState<PhotoAvailabilityFilter>("all");

  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search);

  const selectedStateId =
    stateFilter === "all"
      ? "all"
      : states.find((state) => state.code === stateFilter)?.id ?? "";

  const filters = {
    search: debouncedSearch,
    stateId: isNationalAdmin
      ? selectedStateId
      : "all",
    photoFilter,
    page,
    pageSize: PAGE_SIZE,
  };

  const {
    data,
    isLoading,
    isFetching,
    error,
  } = usePhotoManagementParticipants(filters);

  const participants = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);

  function resetPage() {
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row">
        <Input
          placeholder="Search participant photographs..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            resetPage();
          }}
        />

        {isNationalAdmin && (
          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(event) => {
              setStateFilter(event.target.value);
              resetPage();
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">All States</option>

            {states.map((state) => (
              <option key={state.id} value={state.code}>
                {state.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter by photograph status"
          value={photoFilter}
          onChange={(event) => {
            setPhotoFilter(
              event.target.value as PhotoAvailabilityFilter
            );
            resetPage();
          }}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All Participants</option>
          <option value="available">Photo Reference Saved</option>
          <option value="missing">No Photo Reference</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {error.message}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-lg border py-16 text-center text-sm text-muted-foreground">
          Loading participants...
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {participants.map((participant) => (
            <GalleryCard
              key={participant.id}
              participant={participant}
              onUpload={onUpload}
            />
          ))}
        </div>
      )}

      {!isLoading && !participants.length && !error && (
        <div className="rounded-lg border py-16 text-center text-sm text-muted-foreground">
          No matching participants found.
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {total} participants
          {isFetching && !isLoading ? " · Updating..." : ""}
        </p>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={currentPage === 1 || isFetching}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft className="size-4" />
          </Button>

          <span className="text-sm">
            {currentPage} / {totalPages}
          </span>

          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={currentPage === totalPages || isFetching}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
