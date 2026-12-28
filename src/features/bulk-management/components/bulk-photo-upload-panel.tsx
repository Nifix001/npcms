"use client";

import {
  useRef,
  useState,
} from "react";

import {
  CloudUpload,
  AlertTriangle,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  MatchedPhoto,
} from "../types/photo-matching.types";

import type {
  BulkPhotoUploadItem,
  ConcurrentPhotoUploadOptions,
} from "../types/bulk-photo-upload.types";

import {
  createPendingUploadItem,
  executeConcurrentPhotoUploads,
} from "../services/concurrent-photo-upload";

import {
  BulkPhotoUploadProgress,
} from "./bulk-photo-upload-progress";

interface Props {
  matches: MatchedPhoto[];

  upload: ConcurrentPhotoUploadOptions["upload"];

  onComplete?: (
    items: BulkPhotoUploadItem[]
  ) => void;
}

export function BulkPhotoUploadPanel({
  matches,
  upload,
  onComplete,
}: Props) {
  const [confirmed, setConfirmed] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [hasStarted, setHasStarted] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [items, setItems] =
    useState<BulkPhotoUploadItem[]>([]);

  const busyRef = useRef(false);

  const controllerRef =
    useRef<AbortController | null>(null);

  async function startUpload() {
    if (
      busyRef.current ||
      hasStarted ||
      !confirmed ||
      matches.length === 0
    ) {
      return;
    }

    busyRef.current = true;

    setIsUploading(true);

    setHasStarted(true);

    setError(null);

    const controller =
      new AbortController();

    controllerRef.current = controller;

    try {
      setItems(
        matches.map(
          createPendingUploadItem
        )
      );

      const results =
        await executeConcurrentPhotoUploads({
          matches,

          upload,

          signal: controller.signal,

          onUpdate: (updatedItem) => {
            setItems((previous) =>
              previous.map((item) =>
                item.photoId ===
                  updatedItem.photoId
                  ? updatedItem
                  : item
              )
            );
          },
        });

      setItems(results);

      onComplete?.(results);
    } catch {
      setError(
        "The upload session could not be completed. Review its database status before retrying."
      );
    } finally {
      busyRef.current = false;

      controllerRef.current = null;

      setIsUploading(false);
    }
  }

  return (
    <section className="space-y-5 rounded-xl border bg-card p-5">
      <div className="flex items-start gap-3">
        <CloudUpload className="size-6 text-primary" />

        <div>
          <h2 className="text-lg font-semibold">
            Secure passport photograph upload
          </h2>

          <p className="text-sm text-muted-foreground">
            {matches.length} participant
            photograph assignments.
          </p>
        </div>
      </div>

      {!hasStarted && (
        <>
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 p-3">
            <AlertTriangle className="size-5 shrink-0 text-amber-600" />

            <p className="text-sm">
              Uploading a new passport photograph
              may reset the participant&apos;s
              verification status and require
              another verification review.
            </p>
          </div>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) =>
                setConfirmed(
                  event.target.checked
                )
              }
              className="mt-1 size-4 accent-primary"
            />

            <span>
              I have reviewed the photograph
              assignments and authorize these
              uploads.
            </span>
          </label>

          <Button
            type="button"
            disabled={
              !confirmed ||
              matches.length === 0
            }
            onClick={() =>
              void startUpload()
            }
          >
            Upload {matches.length} photographs
          </Button>
        </>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {items.length > 0 && (
        <BulkPhotoUploadProgress
          items={items}
        />
      )}

      {isUploading && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />

            Processing photographs...
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={() =>
              controllerRef.current?.abort()
            }
          >
            Stop remaining uploads
          </Button>
        </div>
      )}

      {hasStarted && !isUploading && (
        <p className="text-sm text-muted-foreground">
          Processing has ended. Review the
          individual upload outcomes before
          starting another batch.
        </p>
      )}
    </section>
  );
}