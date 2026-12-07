
"use client";

import {
  useState,
} from "react";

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

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import {
  ParticipantPhoto,
} from "./participant-photo";

import {
  getPhotoId,
} from "../services/photo-storage";

import {
  useParticipantPhoto,
} from "../hooks/use-participant-photo";

import type {
  Participant,
} from "@/features/participants/types/participant.types";

const PAGE_SIZE = 12;

function GalleryCard({
  participant,
  onUpload,
}: {
  participant: Participant;
  onUpload: (id: string) => void;
}) {
  const { url, loading } =
    useParticipantPhoto(
      participant.passportPhoto,
      participant.id
    );

  return (
    <Card className="overflow-hidden shadow-none">
      <CardContent className="space-y-3 p-4">
        <ParticipantPhoto
          reference={participant.passportPhoto}
          participantId={participant.id}
          name={getParticipantName(participant)}
          className="aspect-3/4 w-full"
        />

        <div>
          <p className="truncate font-semibold">
            {getParticipantName(participant)}
          </p>

          <p className="break-all text-xs text-muted-foreground">
            {participant.registrationId}
          </p>
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p>{participant.schoolName}</p>

          <p>
            {getStateName(participant.stateId)}
          </p>
        </div>

        <Badge
          variant="outline"
          className={
            url
              ? "bg-emerald-500/10 text-emerald-600"
              : "bg-amber-500/10 text-amber-600"
          }
        >
          {loading
            ? "Loading"
            : url
              ? "Photo Available"
              : "Missing / Unavailable"}
        </Badge>

        <Button
          variant="outline"
          className="w-full"
          onClick={() =>
            onUpload(participant.id)
          }
        >
          <ImagePlus className="mr-2 size-4" />

          {participant.passportPhoto
            ? "Replace Photo"
            : "Upload Photo"}
        </Button>

        <Button
          variant="ghost"
          className="w-full"
          
        >
          <Link
            href={`/participants/${participant.id}`}
            className="flex items-center"
          >
            <ExternalLink className="mr-2 size-4" />

            View Participant
          </Link>
        </Button>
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

  const participants = useParticipants();

  const [search, setSearch] = useState("");

  const [stateFilter, setStateFilter] =
    useState("all");

  const [photoFilter, setPhotoFilter] =
    useState("all");

  const [page, setPage] = useState(1);

  const filtered = participants.filter(
    (participant) => {
      const hasReference = !!getPhotoId(
        participant.passportPhoto
      );

      const matchesSearch = [
        getParticipantName(participant),
        participant.registrationId,
        participant.schoolName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesState =
        stateFilter === "all" ||
        participant.stateId === stateFilter;

      const matchesPhoto =
        photoFilter === "all" ||
        (
          photoFilter === "available" &&
          hasReference
        ) ||
        (
          photoFilter === "missing" &&
          !hasReference
        );

      return (
        matchesSearch &&
        matchesState &&
        matchesPhoto
      );
    }
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row">
        <Input
          placeholder="Search participant photographs..."
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />

        {isNationalAdmin && (
          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(event) => {
              setStateFilter(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">
              All States
            </option>

            {NIGERIAN_STATES.map((state) => (
              <option
                key={state.code}
                value={state.code}
              >
                {state.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter by photograph status"
          value={photoFilter}
          onChange={(event) => {
            setPhotoFilter(event.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">
            All Participants
          </option>

          <option value="available">
            Photo Reference Saved
          </option>

          <option value="missing">
            No Photo Reference
          </option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {visible.map((participant) => (
          <GalleryCard
            key={participant.id}
            participant={participant}
            onUpload={onUpload}
          />
        ))}
      </div>

      {!visible.length && (
        <div className="rounded-lg border py-16 text-center text-sm text-muted-foreground">
          No matching participants found.
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filtered.length} participants
        </p>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={currentPage === 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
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
            disabled={currentPage === totalPages}
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
