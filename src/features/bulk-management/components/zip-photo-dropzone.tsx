"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Archive,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload,
  X,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  useZipPhotoSelection,
} from "../hooks/use-zip-photo-selection";

import {
  formatFileSize,
} from "../utils/format-file-size";


interface ZipPhotoDropzoneProps {
  disabled?: boolean;

  onFilesSelected: (
    files: File[]
  ) => void | Promise<void>;
}


export function ZipPhotoDropzone({
  disabled = false,
  onFilesSelected,
}: ZipPhotoDropzoneProps) {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const busyRef = useRef(false);

  const [isDragging, setIsDragging] =
    useState(false);

  const [isAdding, setIsAdding] =
    useState(false);

  const [localError, setLocalError] =
    useState<string | null>(null);

  const {
    status,

    progress,

    result,

    error,

    isExtracting,

    extract,

    cancel,

    reset,
  } = useZipPhotoSelection();

  const isBusy =
    disabled ||
    isExtracting ||
    isAdding;


  async function handleArchive(
    archive: File
  ) {
    if (
      isBusy ||
      busyRef.current
    ) {
      return;
    }

    busyRef.current = true;

    setLocalError(null);

    try {
      const extracted =
        await extract(archive);

      if (!extracted) {
        return;
      }

      setIsAdding(true);

      // Pass extracted files through the
      // existing photograph validation engine.
      await onFilesSelected(
        extracted.files
      );
    } catch {
      setLocalError(
        "Extracted photographs could not be added."
      );
    } finally {
      setIsAdding(false);

      busyRef.current = false;
    }
  }


  return (
    <section className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        className="hidden"
        disabled={isBusy}
        onChange={(event) => {
          const archive =
            event.target.files?.[0];

          event.target.value = "";

          if (archive) {
            void handleArchive(
              archive
            );
          }
        }}
      />

      <div
        className={[
          "rounded-xl border-2 border-dashed p-6 text-center transition-colors",

          isDragging
            ? "border-primary bg-primary/5"
            : "border-border",

          isBusy
            ? "opacity-70"
            : "",
        ].join(" ")}
        onDragOver={(event) => {
          event.preventDefault();

          if (!isBusy) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() =>
          setIsDragging(false)
        }
        onDrop={(event) => {
          event.preventDefault();

          setIsDragging(false);

          if (isBusy) {
            return;
          }

          const archives = Array.from(
            event.dataTransfer.files
          );

          if (archives.length !== 1) {
            setLocalError(
              "Select one ZIP archive at a time."
            );

            return;
          }

          void handleArchive(
            archives[0]
          );
        }}
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted">
          <Archive className="size-6 text-muted-foreground" />
        </div>

        <h3 className="mt-4 font-semibold">
          Upload a ZIP archive
        </h3>

        <p className="mt-2 text-sm text-muted-foreground">
          Drag and drop a ZIP archive
          containing passport photographs.
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          Maximum 100 MB archive and
          500 photographs.
        </p>

        <Button
          type="button"
          variant="outline"
          className="mt-4"
          disabled={isBusy}
          onClick={() =>
            inputRef.current?.click()
          }
        >
          {isBusy ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Upload className="mr-2 size-4" />
          )}

          {isExtracting
            ? "Extracting..."
            : isAdding
              ? "Validating photographs..."
              : "Select ZIP archive"}
        </Button>
      </div>

      {isExtracting && (
        <div className="space-y-3 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">
              Extracting photographs
            </p>

            <span className="text-sm">
              {progress?.percentage ?? 0}%
            </span>
          </div>

          <progress
            max={100}
            value={
              progress?.percentage ?? 0
            }
            className="h-2 w-full accent-primary"
            aria-label="ZIP extraction progress"
          />

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {progress?.extractedFiles ?? 0}
              {" "}photographs extracted
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={cancel}
            >
              <X className="mr-1 size-4" />

              Cancel
            </Button>
          </div>
        </div>
      )}

      {(error || localError) && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          <AlertCircle className="size-5 shrink-0" />

          <p>{error ?? localError}</p>
        </div>
      )}

      {status === "CANCELLED" && (
        <p className="text-sm text-muted-foreground">
          ZIP extraction cancelled.
          No partial archive was added.
        </p>
      )}

      {result && !isExtracting && (
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 text-green-600" />

            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-medium">
                {result.archiveName}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Archive extraction completed.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">
                Extracted
              </p>

              <p className="text-xl font-semibold">
                {result.files.length}
              </p>
            </div>

            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">
                Skipped
              </p>

              <p className="text-xl font-semibold">
                {result.skippedFiles}
              </p>
            </div>

            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">
                Extracted size
              </p>

              <p className="text-xl font-semibold">
                {formatFileSize(
                  result.totalExtractedBytes
                )}
              </p>
            </div>
          </div>

          {result.issues.length > 0 && (
            <details className="rounded-lg border p-3">
              <summary className="cursor-pointer text-sm font-medium">
                Archive notices
                {" "}({result.issues.length})
              </summary>

              <div className="mt-3 max-h-48 space-y-3 overflow-y-auto">
                {result.issues.map(
                  (issue, index) => (
                    <div
                      key={`${issue.filename}-${index}`}
                      className="text-xs"
                    >
                      <p className="break-all font-medium">
                        {issue.filename}
                      </p>

                      <p className="mt-1 text-muted-foreground">
                        {issue.message}
                      </p>
                    </div>
                  )
                )}
              </div>
            </details>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isBusy}
            onClick={() => {
              reset();

              setLocalError(null);
            }}
          >
            Dismiss archive summary
          </Button>
        </div>
      )}
    </section>
  );
}