"use client";

import { useState } from "react";

import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Link2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  SelectedPhoto,
} from "../types/photo-selection.types";

import type {
  BulkJobOptions,
} from "../types/bulk-job-options.types";

import {
  usePhotoMatching,
} from "../hooks/use-photo-matching";

import {
  PhotoMatchingContext,
} from "./photo-matching-context";

import {
  PhotoMatchingSummary,
} from "./photo-matching-summary";

import {
  PhotoMatchingList,
} from "./photo-matching-list";

import {
  SecureBulkPhotoUpload,
} from "./secure-bulk-photo-upload";

import type {
  MatchedPhoto,
} from "../types/photo-matching.types";

import type {
  BulkPhotoUploadContext,
} from "../types/bulk-photo-upload.types";

interface PhotoMatchingPanelProps {
  photos: SelectedPhoto[];

  options: BulkJobOptions;

  initialImportJobId?: string;

  initialStateId?: string;

  uploadMethod?:
  | "MULTIPLE_FILES"
  | "FOLDER"
  | "ZIP";

  onBack: () => void;
}

export function PhotoMatchingPanel({
  photos,
  options,
  initialImportJobId = "",
  initialStateId = "",
  uploadMethod = "MULTIPLE_FILES",
  onBack,
}: PhotoMatchingPanelProps) {
  const [stateId, setStateId] =
    useState(
      options.states.some(
        (state) => state.id === initialStateId
      )
        ? initialStateId
        : options.states.length === 1
          ? options.states[0].id
          : ""
    );

  const [uploadSession, setUploadSession] =
    useState<{
      matches: MatchedPhoto[];

      context: BulkPhotoUploadContext;
    } | null>(null);

  const [importJobId, setImportJobId] =
    useState(initialImportJobId);

  const {
    context,

    matches,

    summary,

    readyMatches,

    isLoading,

    error,

    loadContext,

    assignParticipant,

    clearAssignment,

    confirmReplacement,

    rerunMatching,

    resetMatching,
  } = usePhotoMatching();

  function handleLoad() {
    if (
      !stateId ||
      !options.currentEdition ||
      isLoading
    ) {
      return;
    }

    if (
      context &&
      !window.confirm(
        "Reloading participants will reset current photograph assignments. Continue?"
      )
    ) {
      return;
    }

    void loadContext(
      {
        stateId,

        editionId:
          options.currentEdition.id,

        importJobId:
          importJobId || null,
      },

      photos
    );
  }

  function handleStateChange(
    value: string
  ) {
    if (
      context &&
      !window.confirm(
        "Changing the state will reset current photograph assignments. Continue?"
      )
    ) {
      return;
    }

    resetMatching();

    setStateId(value);

    setImportJobId("");
  }

  function handleImportJobChange(
    value: string
  ) {
    if (
      context &&
      !window.confirm(
        "Changing the import job will reset current photograph assignments. Continue?"
      )
    ) {
      return;
    }

    setImportJobId(value);

    if (
      stateId &&
      options.currentEdition
    ) {
      void loadContext(
        {
          stateId,

          editionId:
            options.currentEdition.id,

          importJobId: value || null,
        },

        photos
      );
    } else {
      resetMatching();
    }
  }

  function continueToUpload() {
    if (
      !context ||
      readyMatches.length === 0 ||
      isLoading
    ) {
      return;
    }

    const excluded =
      matches.length - readyMatches.length;

    if (
      excluded > 0 &&
      !window.confirm(
        `${excluded} photographs are not ready and will be excluded. Continue with ${readyMatches.length} photographs?`
      )
    ) {
      return;
    }

    setUploadSession({
      matches: [...readyMatches],

      context: {
        stateId: context.stateId,

        editionId: context.editionId,

        importJobId: context.importJobId,
      },
    });
  }


  if (uploadSession) {
    return (
      <SecureBulkPhotoUpload
        matches={uploadSession.matches}
        context={uploadSession.context}
        uploadMethod={uploadMethod}
        onBack={() =>
          setUploadSession(null)
        }
      />
    );
  }

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-3">
            <Link2 className="size-6 text-primary" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Match passport photographs
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Assign selected photographs
              to registered participants.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isLoading}
          onClick={() => {
            if (
              matches.length === 0 ||
              window.confirm(
                "Return to selection? Current participant assignments will be cleared."
              )
            ) {
              onBack();
            }
          }}
        >
          <ArrowLeft className="mr-2 size-4" />

          Back to selection
        </Button>
      </div>

      <PhotoMatchingContext
        options={options}
        stateId={stateId}
        importJobId={importJobId}
        importJobs={
          context?.importJobs ?? []
        }
        isLoading={isLoading}
        onStateChange={handleStateChange}
        onImportJobChange={
          handleImportJobChange
        }
        onLoad={handleLoad}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-5 shrink-0" />

          <p>{error}</p>
        </div>
      )}

      {context && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {context.participants.length}{" "}
              authorized participants loaded
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (
                  window.confirm(
                    "Rerun automatic matching and clear manual assignments?"
                  )
                ) {
                  rerunMatching(photos);
                }
              }}
            >
              <RefreshCw className="mr-2 size-4" />

              Rerun automatic matching
            </Button>
          </div>

          <PhotoMatchingSummary
            summary={summary}
          />

          <PhotoMatchingList
            key={`${context.stateId}:${context.editionId}:${context.importJobId ?? "none"}`}
            matches={matches}
            participants={context.participants}
            onAssign={assignParticipant}
            onClear={clearAssignment}
            onConfirmReplacement={
              confirmReplacement
            }
          />

          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">
                {readyMatches.length} photographs
                ready for upload
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Unmatched photographs, conflicts
                and unconfirmed replacements
                are excluded.
              </p>
            </div>

            <Button
              type="button"
              disabled={
                isLoading ||
                readyMatches.length === 0
              }
              onClick={continueToUpload}
            >
              Continue to secure upload
            </Button>
          </div>
        </>
      )}

      <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
        Review all photograph assignments before
        continuing. The server will independently
        validate the assignments and verify the
        uploaded photograph content.
      </p>
    </section>
  );
}