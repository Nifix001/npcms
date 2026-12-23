"use client";

import {
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  Loader2,
} from "lucide-react";

import {
  useQueryClient,
} from "@tanstack/react-query";

import { Button } from "@/components/ui/button";

import {
  BulkPhotoUploadPanel,
} from "./bulk-photo-upload-panel";

import {
  prepareBulkPhotoJobAction,
  skipBulkPhotoItemAction,
  completeBulkPhotoJobAction,
} from "../actions/bulk-photo-upload.actions";

import {
  uploadPreparedPassportPhoto,
} from "../services/bulk-photo-storage.client";

import type {
  MatchedPhoto,
} from "../types/photo-matching.types";

import type {
  BulkPhotoUploadItem,
  BulkPhotoUploadContext,
} from "../types/bulk-photo-upload.types";

import type {
  PreparedBulkPhotoJob,
} from "../schemas/bulk-photo-upload.schema";


interface Props {
  matches: MatchedPhoto[];

  context: BulkPhotoUploadContext;

  uploadMethod:
    | "MULTIPLE_FILES"
    | "FOLDER"
    | "ZIP";

  onBack: () => void;
}


export function SecureBulkPhotoUpload({
  matches,
  context,
  uploadMethod,
  onBack,
}: Props) {
  const queryClient = useQueryClient();

  const requestIdRef =
    useRef<string | null>(null);

  const busyRef = useRef(false);

  const [job, setJob] =
    useState<PreparedBulkPhotoJob | null>(
      null
    );

  const [isPreparing, setIsPreparing] =
    useState(false);

  const [hasAttempted, setHasAttempted] =
    useState(false);

  const [isCompleting, setIsCompleting] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [completionMessage, setCompletionMessage] =
    useState<string | null>(null);


  async function prepareJob() {
    if (
      busyRef.current ||
      job ||
      matches.length === 0
    ) {
      return;
    }

    busyRef.current = true;

    setIsPreparing(true);

    setHasAttempted(true);

    setError(null);

    requestIdRef.current ??=
      crypto.randomUUID();

    try {
      const items = matches.map(
        (match) => {
          if (
            !match.participant ||
            !match.method ||
            match.status !== "MATCHED"
          ) {
            throw new Error(
              "Invalid photograph assignment."
            );
          }

          return {
            photoId: match.photo.id,

            participantId:
              match.participant.id,

            originalFilename:
              match.photo.originalFilename,

            matchMethod:
              match.method,

            expectedCurrentDocumentId:
              match.participant
                .currentPhotoDocumentId,

            replaceExistingPhoto:
              match.replaceExistingPhoto,
          };
        }
      );

      const response =
        await prepareBulkPhotoJobAction({
          requestId:
            requestIdRef.current,

          stateId:
            context.stateId,

          editionId:
            context.editionId,

          importJobId:
            context.importJobId,

          uploadMethod,

          items,
        });

      if (!response.success) {
        setError(response.error);

        return;
      }

      const prepared = response.data;

      const assignments = new Map(
        prepared.items.map(
          (item) => [
            item.photoId,
            item.participantId,
          ]
        )
      );

      if (
        prepared.items.length !== matches.length ||
        matches.some(
          (match) =>
            assignments.get(match.photo.id) !==
            match.participant?.id
        )
      ) {
        throw new Error(
          "Photograph job assignment mismatch."
        );
      }

      setJob(prepared);

      void queryClient.invalidateQueries();
    } catch {
      setError(
        "Job creation could not be confirmed. Retry this request rather than creating a new batch."
      );
    } finally {
      busyRef.current = false;

      setIsPreparing(false);
    }
  }


  async function finishJob(
    results: BulkPhotoUploadItem[]
  ) {
    if (!job) {
      return;
    }

    setIsCompleting(true);

    setError(null);

    try {
      // Only items that never reached Storage
      // reservation may be skipped here.
      for (const result of results) {
        if (
          result.status !== "FAILED" &&
          result.status !== "SKIPPED"
        ) {
          continue;
        }

        const item = job.items.find(
          (entry) =>
            entry.photoId === result.photoId
        );

        if (!item) {
          continue;
        }

        // The server independently confirms
        // that the item is not reserved.
        await skipBulkPhotoItemAction({
          itemId: item.itemId,
        });
      }

      const response =
        await completeBulkPhotoJobAction({
          jobId: job.jobId,
        });

      if (!response.success) {
        setError(response.error);

        return;
      }

      const unresolved = results.filter(
        (item) =>
          item.status === "UNCONFIRMED"
      ).length;

      setCompletionMessage(
        unresolved > 0
          ? "Some uploads require recovery. Review the database-backed job history before retrying."
          : "Upload processing has ended. Review the authoritative job status in the photograph upload history."
      );
    } catch {
      setError(
        "Job completion could not be confirmed."
      );
    } finally {
      setIsCompleting(false);

      void queryClient.invalidateQueries();
    }
  }


  return (
    <section className="space-y-5">
      {!job && (
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <div>
            <h2 className="text-lg font-semibold">
              Prepare secure upload job
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {matches.length} photograph
              assignments will be validated
              and recorded.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={
                isPreparing ||
                hasAttempted
              }
              onClick={onBack}
            >
              Back to matching
            </Button>

            <Button
              type="button"
              disabled={
                isPreparing ||
                matches.length === 0
              }
              onClick={() =>
                void prepareJob()
              }
            >
              {isPreparing && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}

              {isPreparing
                ? "Preparing..."
                : hasAttempted
                  ? "Retry job preparation"
                  : "Create upload job"}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-5 shrink-0" />

          <p>{error}</p>
        </div>
      )}

      {job && (
        <>
          <p className="break-all text-xs text-muted-foreground">
            Upload job: {job.jobId}
          </p>

          <BulkPhotoUploadPanel
            matches={matches}
            upload={async (
              match,
              prepared,
              onFinalizing
            ) => {
              const item = job.items.find(
                (entry) =>
                  entry.photoId ===
                  match.photo.id
              );

              if (
                !item ||
                item.participantId !==
                  match.participant?.id
              ) {
                throw new Error(
                  "Upload assignment unavailable."
                );
              }

              return uploadPreparedPassportPhoto(
                item.itemId,

                prepared,

                onFinalizing
              );
            }}
            onComplete={(results) => {
              void finishJob(results);
            }}
          />
        </>
      )}

      {isCompleting && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />

          Updating upload job status...
        </p>
      )}

      {completionMessage && (
        <div className="rounded-lg border p-4 text-sm">
          {completionMessage}
        </div>
      )}
    </section>
  );
}