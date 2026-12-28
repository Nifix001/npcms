"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  UserRound,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";

import {
  PHOTO_MATCHING_LIMITS,
  PHOTO_MATCH_METHOD_LABELS,
  PHOTO_MATCH_STATUS_LABELS,
} from "../constants/photo-matching.constants";

import type {
  MatchedPhoto,
  PhotoParticipantCandidate,
  PhotoMatchStatus,
} from "../types/photo-matching.types";

interface PhotoMatchingListProps {
  matches: MatchedPhoto[];

  participants: PhotoParticipantCandidate[];

  onAssign: (
    photoId: string,
    participantId: string
  ) => void;

  onClear: (photoId: string) => void;

  onConfirmReplacement: (
    photoId: string,
    confirmed: boolean
  ) => void;
}

function MatchingPhotoPreview({
  file,
}: {
  file: File;
}) {
  const [previewState, setPreviewState] =
    useState<{
      file: File;
      url: string;
    } | null>(null);

  const url =
    previewState?.file === file
      ? previewState.url
      : null;

  useEffect(() => {
    const preview =
      URL.createObjectURL(file);

    let active = true;

    const image = new Image();

    image.src = preview;

    void image
      .decode()
      .then(() => {
        if (active) {
          setPreviewState({
            file,
            url: preview,
          });
        }
      })
      .catch(() => {
        if (active) {
          setPreviewState(null);
        }
      });

    return () => {
      active = false;

      URL.revokeObjectURL(preview);
    };
  }, [file]);

  return (
    <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Selected passport photograph"
          className="size-full object-contain"
        />
      ) : (
        <UserRound className="size-6 text-muted-foreground" />
      )}
    </div>
  );
}

function ParticipantAssignment({
  match,
  participants,
  onAssign,
  onClear,
}: {
  match: MatchedPhoto;

  participants: PhotoParticipantCandidate[];

  onAssign: (
    photoId: string,
    participantId: string
  ) => void;

  onClear: (photoId: string) => void;
}) {
  const [isOpen, setIsOpen] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const results = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    if (query.length < 2) {
      return [];
    }

    return participants
      .filter((participant) => {
        const value = [
          participant.fullName,

          participant.registrationId,

          participant.schoolName,
        ]
          .join(" ")
          .toLowerCase();

        return value.includes(query);
      })
      .slice(
        0,
        PHOTO_MATCHING_LIMITS
          .SEARCH_RESULT_LIMIT
      );
  }, [participants, search]);

  return (
    <div className="space-y-3">
      {match.participant && (
        <div className="rounded-lg border bg-muted/30 p-3">
          <p className="text-sm font-medium">
            {match.participant.fullName}
          </p>

          <p className="mt-1 font-mono text-xs">
            {match.participant.registrationId}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {match.participant.schoolName}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setIsOpen((previous) => !previous)
          }
        >
          {match.participant
            ? "Change participant"
            : "Assign participant"}
        </Button>

        {match.participant && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() =>
              onClear(match.photo.id)
            }
          >
            Remove assignment
          </Button>
        )}
      </div>

      {isOpen && (
        <div className="space-y-2 rounded-lg border p-3">
          <input
            type="search"
            value={search}
            placeholder="Search participant name or ID..."
            aria-label="Search participants"
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          {search.trim().length < 2 ? (
            <p className="text-xs text-muted-foreground">
              Enter at least two characters.
            </p>
          ) : results.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No matching participants.
            </p>
          ) : (
            <div className="max-h-60 divide-y overflow-y-auto rounded-md border">
              {results.map((participant) => (
                <button
                  key={participant.id}
                  type="button"
                  className="block w-full space-y-1 p-3 text-left hover:bg-muted"
                  onClick={() => {
                    onAssign(
                      match.photo.id,

                      participant.id
                    );

                    setSearch("");

                    setIsOpen(false);
                  }}
                >
                  <p className="text-sm font-medium">
                    {participant.fullName}
                  </p>

                  <p className="font-mono text-xs">
                    {participant.registrationId}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {participant.schoolName}
                  </p>
                </button>
              ))}
            </div>
          )}

          {results.length ===
            PHOTO_MATCHING_LIMITS
              .SEARCH_RESULT_LIMIT && (
              <p className="text-xs text-muted-foreground">
                Refine your search to find more
                specific participants.
              </p>
            )}
        </div>
      )}
    </div>
  );
}

export function PhotoMatchingList({
  matches,
  participants,
  onAssign,
  onClear,
  onConfirmReplacement,
}: PhotoMatchingListProps) {
  const [filter, setFilter] =
    useState<PhotoMatchStatus | "ALL">(
      "ALL"
    );

  const [page, setPage] =
    useState(1);

  const filtered = matches.filter(
    (match) =>
      filter === "ALL" ||
      match.status === filter
  );

  const pageSize =
    PHOTO_MATCHING_LIMITS
      .PREVIEW_PAGE_SIZE;

  const totalPages = Math.max(
    1,

    Math.ceil(
      filtered.length / pageSize
    )
  );

  const currentPage =
    Math.min(page, totalPages);

  const visible = filtered.slice(
    (currentPage - 1) * pageSize,

    currentPage * pageSize
  );

  const filters = [
    "ALL",
    "MATCHED",
    "UNMATCHED",
    "CONFLICT",
  ] as const;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <Button
            key={item}
            type="button"
            size="sm"
            variant={
              filter === item
                ? "default"
                : "outline"
            }
            onClick={() => {
              setFilter(item);

              setPage(1);
            }}
          >
            {item === "ALL"
              ? "All"
              : PHOTO_MATCH_STATUS_LABELS[item]}
          </Button>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No photographs match this filter.
        </p>
      )}

      <div className="space-y-3">
        {visible.map((match) => (
          <div
            key={match.photo.id}
            className="space-y-4 rounded-lg border p-4"
          >
            <div className="flex items-start gap-3">
              <MatchingPhotoPreview
                file={match.photo.file}
              />

              <div className="min-w-0 flex-1 space-y-2">
                <p className="break-all text-sm font-medium">
                  {match.photo.originalFilename}
                </p>

                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant={
                      match.status === "CONFLICT"
                        ? "destructive"
                        : "outline"
                    }
                  >
                    {
                      PHOTO_MATCH_STATUS_LABELS[
                      match.status
                      ]
                    }
                  </Badge>

                  {match.method && (
                    <Badge variant="secondary">
                      {
                        PHOTO_MATCH_METHOD_LABELS[
                        match.method
                        ]
                      }
                    </Badge>
                  )}
                </div>

                {match.message && (
                  <p className="text-xs text-muted-foreground">
                    {match.message}
                  </p>
                )}
              </div>
            </div>

            <ParticipantAssignment
              match={match}
              participants={participants}
              onAssign={onAssign}
              onClear={onClear}
            />

            {match.participant
              ?.hasExistingPhoto && (
                <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <AlertTriangle className="size-4 text-amber-600" />

                    Existing passport photograph
                  </div>

                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={
                        match.replaceExistingPhoto
                      }
                      disabled={
                        match.status !== "MATCHED"
                      }
                      onChange={(event) =>
                        onConfirmReplacement(
                          match.photo.id,

                          event.target.checked
                        )
                      }
                      className="mt-1 size-4 accent-primary"
                    />

                    <span>
                      I authorize replacement
                      of the existing photograph.
                    </span>
                  </label>
                </div>
              )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {filtered.length} photographs
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
          >
            <ChevronLeft className="size-4" />
          </Button>

          <span className="text-xs">
            {currentPage} / {totalPages}
          </span>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={
              currentPage >= totalPages
            }
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}