"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";

import {
  PHOTO_SELECTION_LIMITS,
} from "../constants/photo-selection.constants";

import type {
  SelectedPhoto,
} from "../types/photo-selection.types";

import {
  formatFileSize,
} from "../utils/format-file-size";

type PhotoFilter =
  | "ALL"
  | "VALID"
  | "INVALID";

interface PhotoPreviewProps {
  photo: SelectedPhoto;
}

function PhotoPreview({
  photo,
}: PhotoPreviewProps) {
 const [previewState, setPreviewState] =
  useState<{
    file: File;
    url: string;
  } | null>(null);

const previewUrl =
  photo.metadata &&
  previewState?.file === photo.file
    ? previewState.url
    : null;

useEffect(() => {
  if (!photo.metadata) {
    return;
  }

  const url = URL.createObjectURL(
    photo.file
  );

  let active = true;

  const image = new Image();

  image.src = url;

  void image
    .decode()
    .then(() => {
      if (active) {
        setPreviewState({
          file: photo.file,
          url,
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

    URL.revokeObjectURL(url);
  };
}, [photo.file, photo.metadata]);

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
      {previewUrl && photo.metadata ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Passport photograph preview"
          className="size-full object-contain"
          loading="lazy"
          onError={() =>
            setPreviewState(null)
          }
        />
      ) : (
        <ImageOff className="size-5 text-muted-foreground" />
      )}
    </div>
  );
}

interface PhotoSelectionListProps {
  photos: SelectedPhoto[];

  disabled?: boolean;

  onRemove: (id: string) => void;
}

export function PhotoSelectionList({
  photos,
  disabled = false,
  onRemove,
}: PhotoSelectionListProps) {
  const [filter, setFilter] =
    useState<PhotoFilter>("ALL");

  const [search, setSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const pageSize =
    PHOTO_SELECTION_LIMITS.PAGE_SIZE;

  const filteredPhotos = useMemo(
    () => {
      const searchValue =
        search.trim().toLowerCase();

      return photos.filter((photo) => {
        const matchesFilter =
          filter === "ALL" ||
          photo.status === filter;

        const matchesSearch =
          !searchValue ||
          photo.originalFilename
            .toLowerCase()
            .includes(searchValue);

        return (
          matchesFilter &&
          matchesSearch
        );
      });
    },
    [photos, filter, search]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredPhotos.length / pageSize
    )
  );

  const currentPage = Math.min(
    page,
    totalPages
  );

  const visiblePhotos =
    filteredPhotos.slice(
      (currentPage - 1) * pageSize,

      currentPage * pageSize
    );

  const filters: {
    value: PhotoFilter;
    label: string;
  }[] = [
    {
      value: "ALL",
      label: "All",
    },
    {
      value: "VALID",
      label: "Valid",
    },
    {
      value: "INVALID",
      label: "Invalid",
    },
  ];

  if (photos.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">
          Selected photographs
        </h3>

        <p className="mt-1 text-sm text-muted-foreground">
          Review photograph previews
          and resolve validation issues.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          placeholder="Search filenames..."
          aria-label="Search photograph filenames"
          className="h-9 w-full rounded-md border bg-background px-3 text-sm sm:max-w-xs"
          onChange={(event) => {
            setSearch(event.target.value);

            setPage(1);
          }}
        />

        <div className="flex gap-2">
          {filters.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={
                filter === item.value
                  ? "default"
                  : "outline"
              }
              onClick={() => {
                setFilter(item.value);

                setPage(1);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {visiblePhotos.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No photographs match the
          selected filters.
        </div>
      ) : (
        <div className="divide-y rounded-lg border">
          {visiblePhotos.map((photo) => (
            <div
              key={photo.id}
              className="flex items-start gap-3 p-3"
            >
              <PhotoPreview photo={photo} />

              <div className="min-w-0 flex-1 space-y-1">
                <p
                  className="break-all text-sm font-medium"
                  title={photo.originalFilename}
                >
                  {photo.originalFilename}
                </p>

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span>
                    {formatFileSize(photo.size)}
                  </span>

                  {photo.metadata && (
                    <span>
                      {photo.metadata.width}
                      {" × "}
                      {photo.metadata.height}
                      {" px"}
                    </span>
                  )}
                </div>

                <Badge
                  variant={
                    photo.status === "VALID"
                      ? "outline"
                      : "destructive"
                  }
                >
                  {photo.status === "VALID" ? (
                    <CheckCircle2 className="mr-1 size-3 text-green-600" />
                  ) : (
                    <AlertCircle className="mr-1 size-3" />
                  )}

                  {photo.status}
                </Badge>

                {photo.issues.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {photo.issues.map(
                      (issue) => (
                        <p
                          key={issue.code}
                          className="text-xs text-destructive"
                        >
                          {issue.message}
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                aria-label={`Remove ${photo.originalFilename}`}
                onClick={() =>
                  onRemove(photo.id)
                }
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Showing {visiblePhotos.length} of{" "}
          {filteredPhotos.length} photographs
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

          <span className="text-xs tabular-nums">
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