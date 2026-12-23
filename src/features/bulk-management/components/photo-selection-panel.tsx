"use client";

import {
  AlertCircle,
  Camera,
  Loader2,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  usePhotoSelection,
} from "../hooks/use-photo-selection";

import {
  PhotoDropzone,
} from "./photo-dropzone";

import {
  PhotoSelectionSummary,
} from "./photo-selection-summary";

import {
  PhotoSelectionList,
} from "./photo-selection-list";

import { useState } from "react";

import type {
  BulkJobOptions,
} from "../types/bulk-job-options.types";

import {
  PhotoMatchingPanel,
} from "./photo-matching-panel";

import {
  ZipPhotoDropzone,
} from "./zip-photo-dropzone";

interface PhotoSelectionPanelProps {
  canUpload: boolean;

  options: BulkJobOptions;

  initialImportJobId?: string;

  initialStateId?: string;
}

export function PhotoSelectionPanel({
  canUpload,
  options,
  initialImportJobId = "",
  initialStateId = "",
}: PhotoSelectionPanelProps) {
  const [step, setStep] = useState<
    "SELECTION" | "MATCHING"
  >("SELECTION");

  const [uploadMode, setUploadMode] =
  useState<"DIRECT" | "ZIP">(
    "DIRECT"
  );

  const {
    photos,

    validPhotos,

    selectionMethod,

    summary,

    isValidating,

    progress,

    error,

    addFiles,

    removePhoto,

    removeInvalidPhotos,

    cancelValidation,

    clearSelection,
  } = usePhotoSelection();

  const progressPercentage =
    progress.totalFiles > 0
      ? Math.round(
        (
          progress.processedFiles /
          progress.totalFiles
        ) * 100
      )
      : 0;

  if (!canUpload) {
    if (step === "MATCHING") {
      return (
        <PhotoMatchingPanel
          photos={validPhotos}
          options={options}
          initialImportJobId={initialImportJobId}
          initialStateId={initialStateId}
          uploadMethod={
            selectionMethod ?? "MULTIPLE_FILES"
          }
          onBack={() =>
            setStep("SELECTION")
          }
        />
      );
    }
    return (
      <section className="rounded-lg border bg-card p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="size-5 shrink-0 text-muted-foreground" />

          <div>
            <h3 className="font-medium">
              Photograph selection unavailable
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Your administrator account does
              not have permission to upload
              participant photographs.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-3">
          <Camera className="size-6 text-primary" />
        </div>

        <div>
          <h2 className="text-lg font-semibold">
            Bulk passport photograph selection
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Select multiple passport photographs
            or an entire folder from your computer.
            A ZIP archive is not required.
          </p>
        </div>
      </div>
<div className="space-y-4">
  <div className="flex flex-wrap gap-2">
    <Button
      type="button"
      variant={
        uploadMode === "DIRECT"
          ? "default"
          : "outline"
      }
      disabled={isValidating}
      onClick={() =>
        setUploadMode("DIRECT")
      }
    >
      Photographs or folder
    </Button>

    <Button
      type="button"
      variant={
        uploadMode === "ZIP"
          ? "default"
          : "outline"
      }
      disabled={isValidating}
      onClick={() =>
        setUploadMode("ZIP")
      }
    >
      ZIP archive
    </Button>
  </div>

  {uploadMode === "DIRECT" ? (
    <PhotoDropzone
      disabled={isValidating}
      isValidating={isValidating}
      onFilesSelected={addFiles}
    />
  ) : (
    <ZipPhotoDropzone
      disabled={isValidating}
      onFilesSelected={(files) =>
        addFiles(files, "ZIP")
      }
    />
  )}
</div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-5 shrink-0" />

          <p>{error}</p>
        </div>
      )}

      {isValidating && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Loader2 className="size-4 animate-spin text-primary" />

              <p
                role="status"
                className="text-sm font-medium"
              >
                Validating photographs
              </p>
            </div>

            <span className="text-sm tabular-nums">
              {progressPercentage}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Photograph validation progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercentage}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width:
                  `${progressPercentage}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {progress.processedFiles} of{" "}
              {progress.totalFiles} processed
            </p>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={cancelValidation}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <>
          <PhotoSelectionSummary
            summary={summary}
          />

          <div className="flex flex-wrap justify-end gap-2">
            {summary.invalidFiles > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isValidating}
                onClick={removeInvalidPhotos}
              >
                Remove invalid photographs
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isValidating}
              onClick={() => {
                if (
                  window.confirm(
                    "Remove all selected photographs?"
                  )
                ) {
                  clearSelection();
                }
              }}
            >
              <Trash2 className="mr-2 size-4" />

              Clear selection
            </Button>
          </div>

          <PhotoSelectionList
            photos={photos}
            disabled={isValidating}
            onRemove={removePhoto}
          />

          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">
                {summary.validFiles} valid
                photographs selected
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Participant matching will be
                available in the next
                implementation milestone.
              </p>
            </div>

            <Button
              type="button"
              disabled={
                isValidating ||
                summary.validFiles === 0 ||
                summary.invalidFiles > 0
              }
              onClick={() =>
                setStep("MATCHING")
              }
            >
              Continue to matching
            </Button>
          </div>
        </>
      )}

      <p className="mt-1 text-xs text-muted-foreground">
        Resolve invalid photographs before
        proceeding to participant matching.
      </p>
    </section>
  );
}