"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import {
  useQueryClient,
} from "@tanstack/react-query";

import { Button } from "@/components/ui/button";

import {
  createPhotoRetryJobAction,
  abandonPhotoReservationAction,
  cleanupFailedPhotoReservationAction,
} from "../actions/bulk-recovery.actions";

import {
  completeBulkPhotoJobAction,
} from "../actions/bulk-photo-upload.actions";


interface RecoveryItem {
  id: string;

  status: string;

  updated_at: string;

  retry_count: number;

  document_id: string | null;
}


interface Props {
  jobId: string;

  jobStatus: string;

  item?: RecoveryItem;

  onRetryJobCreated?: (
    jobId: string
  ) => void;
}


export function PhotoRecoveryControls({
  jobId,
  jobStatus,
  item,
  onRetryJobCreated,
}: Props) {
  const queryClient = useQueryClient();

  const busyRef = useRef(false);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);


  async function execute(
    operation: () => Promise<void>
  ) {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;

    setBusy(true);

    setError(null);

    setMessage(null);

    try {
      await operation();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Recovery operation failed."
      );
    } finally {
      busyRef.current = false;

      setBusy(false);

      await queryClient.invalidateQueries();
    }
  }


  const canRetryJob =
    !item &&
    (
      jobStatus === "FAILED" ||
      jobStatus === "PARTIALLY_COMPLETED"
    );


  const canAbandon =
    item?.status === "UPLOADING" &&
    jobStatus === "PROCESSING";


  const canCleanup =
    item?.status === "FAILED" &&
    Boolean(item.document_id);


  return (
    <div className="space-y-2">
      {item && (
        <p className="text-xs text-muted-foreground">
          Recovery attempts: {item.retry_count}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canRetryJob && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(
                "Create a retry job for failed and skipped photographs?"
              )) {
                return;
              }

              void execute(async () => {
                const result =
                  await createPhotoRetryJobAction({
                    jobId,
                  });

                if (!result.success) {
                  throw new Error(
                    result.error
                  );
                }

                setMessage(
                  `Retry job created: ${result.data.jobId}`
                );

                onRetryJobCreated?.(
                  result.data.jobId
                );
              });
            }}
          >
            {busy ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 size-4" />
            )}

            Retry unsuccessful photographs
          </Button>
        )}

        {canAbandon && item && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(
                "Abandon this pending reservation? The participant's current photograph will not be deleted."
              )) {
                return;
              }

              void execute(async () => {
                const result =
                  await abandonPhotoReservationAction({
                    itemId: item.id,
                  });

                if (!result.success) {
                  throw new Error(
                    result.error
                  );
                }

                const completion =
                  await completeBulkPhotoJobAction({
                    jobId,
                  });

                if (!completion.success) {
                  throw new Error(
                    completion.error
                  );
                }

                setMessage(
                  "Reservation abandoned. Storage cleanup becomes available after the inactivity period."
                );
              });
            }}
          >
            Abandon reservation
          </Button>
        )}

        {canCleanup && item && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(
                "Remove the failed photograph object from Storage?"
              )) {
                return;
              }

              void execute(async () => {
                const result =
                  await cleanupFailedPhotoReservationAction({
                    itemId: item.id,
                  });

                if (!result.success) {
                  throw new Error(
                    result.error
                  );
                }

                setMessage(
                  "Failed reservation cleanup confirmed."
                );
              });
            }}
          >
            <Trash2 className="mr-2 size-4" />

            Clean failed reservation
          </Button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs text-destructive"
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="break-all text-xs text-muted-foreground"
        >
          {message}
        </p>
      )}
    </div>
  );
}