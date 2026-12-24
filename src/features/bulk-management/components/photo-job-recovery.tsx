"use client";

import {
  useRef,
  useState,
} from "react";

import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  getPhotoJobRecoveryDetailsAction,
} from "../actions/photo-job-recovery.actions";

import {
  finalizeBulkPhotoItemAction,
  completeBulkPhotoJobAction,
  skipBulkPhotoItemAction,
} from "../actions/bulk-photo-upload.actions";

import {
  preparePassportPhoto,
} from "../utils/prepare-passport-photo";

import {
  uploadPreparedPassportPhoto,
} from "../services/bulk-photo-storage.client";

import {
  PhotoRecoveryControls,
} from "./photo-recovery-controls";

import {
  recordPhotoRecoveryAttemptAction,
} from "../actions/bulk-recovery.actions";

interface Props {
  adminId: string;

  jobId: string;

  onRetryJobCreated?: (
    jobId: string
  ) => void;
}

export function PhotoJobRecovery({
  adminId,
  jobId,
  onRetryJobCreated,
}: Props) {
  const queryClient = useQueryClient();

  const busyRef = useRef(false);

  const [busyItem, setBusyItem] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const queryKey = [
    "photo-job-recovery",
    adminId,
    jobId,
  ];

  const query = useQuery({
    queryKey,

    queryFn: async () => {
      const result =
        await getPhotoJobRecoveryDetailsAction({
          jobId,
        });

      if (!result.success) {
        throw new Error(result.error);
      }

      return result.data;
    },

    refetchInterval: (query) =>
      query.state.data?.job.status ===
        "PROCESSING"
        ? 5000
        : false,

    staleTime: 0,
  });

  async function execute(
    itemId: string,

    operation: () => Promise<void>
  ) {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;

    setBusyItem(itemId);

    setMessage(null);

    setError(null);

    try {
      await operation();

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
        "Operation completed. Job status refreshed."
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Recovery could not be confirmed."
      );
    } finally {
      busyRef.current = false;

      setBusyItem(null);

      await queryClient.invalidateQueries();
    }
  }

  if (query.isPending) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading photograph records...
      </p>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-destructive">
          Photograph records could not be loaded.
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void query.refetch()
          }
        >
          Retry
        </Button>
      </div>
    );
  }
  const {
    job,
    items,
    canRecover,
    isOwner,
  } = query.data;

  return (
    <section className="space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">
            Photograph job details
          </h3>

          <p className="text-xs text-muted-foreground">
            {job.status} · {items.length} records
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={
            query.isFetching ||
            busyItem !== null
          }
          onClick={() =>
            void query.refetch()
          }
        >
          <RefreshCw className="mr-2 size-4" />
          Refresh
        </Button>
      </div>

      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="max-h-125 space-y-2 overflow-y-auto">
        {items.map((item) => {
          const recoverable =
            canRecover &&
            (
              item.status === "MATCHED" ||
              item.status === "UPLOADING"
            );

          return (
            <div
              key={item.id}
              className="space-y-3 rounded-lg border p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium">
                    {item.original_filename}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {item.status}
                  </p>
                </div>

                {busyItem === item.id && (
                  <Loader2 className="size-4 animate-spin" />
                )}
              </div>

              {item.error_message && (
                <p className="text-xs text-muted-foreground">
                  {item.error_message}
                </p>
              )}

              {recoverable && (
                <div className="flex flex-wrap gap-2">
                  {item.status === "UPLOADING" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyItem !== null}
                      onClick={() =>
                        void execute(
                          item.id,
                          async () => {
                            const attempt =
                              await recordPhotoRecoveryAttemptAction({
                                itemId: item.id,
                              });

                            if (!attempt.success) {
                              throw new Error(
                                attempt.error
                              );
                            }

                            const result =
                              await finalizeBulkPhotoItemAction({
                                itemId: item.id,
                              });

                            if (!result.success) {
                              throw new Error(
                                result.error
                              );
                            }
                          }
                        )
                      }
                    >
                      Recover stored photo
                    </Button>
                  )}

                  <label
                    className={
                      busyItem !== null
                        ? "pointer-events-none opacity-50"
                        : "cursor-pointer"
                    }
                  >
                    <span className="inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-medium">
                      <Upload className="size-3" />
                      Reselect photograph
                    </span>

                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      disabled={busyItem !== null}
                      onChange={(event) => {
                        const file =
                          event.target.files?.[0];

                        event.target.value = "";

                        if (!file) return;

                        const expected =
                          item.original_filename
                            .normalize("NFC")
                            .trim()
                            .toLowerCase();

                        const actual =
                          file.name
                            .normalize("NFC")
                            .trim()
                            .toLowerCase();

                        if (actual !== expected) {
                          setError(
                            "Select the original photograph with the recorded filename."
                          );

                          return;
                        }

                        if (!window.confirm(
                          `Resume upload for ${item.original_filename}?`
                        )) {
                          return;
                        }

                        void execute(
                          item.id,
                          async () => {
                            const prepared =
                              await preparePassportPhoto(file);

                            const attempt =
                              await recordPhotoRecoveryAttemptAction({
                                itemId: item.id,
                              });

                            if (!attempt.success) {
                              throw new Error(
                                attempt.error
                              );
                            }

                            await uploadPreparedPassportPhoto(
                              item.id,

                              prepared,

                              () => { }
                            );
                          }
                        );
                      }}
                    />
                  </label>

                  {item.status === "MATCHED" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busyItem !== null}
                      onClick={() => {
                        if (!window.confirm(
                          "Skip this photograph?"
                        )) {
                          return;
                        }

                        void execute(
                          item.id,
                          async () => {
                            const result =
                              await skipBulkPhotoItemAction({
                                itemId: item.id,
                              });

                            if (!result.success) {
                              throw new Error(
                                result.error
                              );
                            }
                          }
                        );
                      }}
                    >
                      Skip
                    </Button>
                  )}
                </div>
              )}
              {isOwner && (
                <PhotoRecoveryControls
                  jobId={job.id}
                  jobStatus={job.status}
                  item={item}
                />
              )}
            </div>

          );
        })}
      </div>

      {canRecover && (
        <Button
          variant="outline"
          disabled={busyItem !== null}
          onClick={() =>
            void execute(
              jobId,
              async () => { }
            )
          }
        >
          Recalculate job status
        </Button>
      )}
    </section>
  );
}