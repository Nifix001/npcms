"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CloudUpload,
  FolderOpen,
  Images,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  PHOTO_FILE_ACCEPT,
  PHOTO_SELECTION_LIMITS,
} from "../constants/photo-selection.constants";

import type {
  PhotoSelectionMethod,
} from "../types/photo-selection.types";

interface PhotoDropzoneProps {
  disabled?: boolean;

  isValidating: boolean;

  onFilesSelected: (
    files: File[],
    method: PhotoSelectionMethod
  ) => void;
}

export function PhotoDropzone({
  disabled = false,
  isValidating,
  onFilesSelected,
}: PhotoDropzoneProps) {
  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const folderInputRef =
    useRef<HTMLInputElement>(null);

  const dragDepth = useRef(0);

  const [isDragging, setIsDragging] =
    useState(false);

  const [
    supportsFolderSelection,
    setSupportsFolderSelection,
  ] = useState(false);

  const unavailable =
    disabled || isValidating;

  useEffect(() => {
    const input = folderInputRef.current;

    if (!input) {
      return;
    }

    const supported =
      "webkitdirectory" in input;

    setSupportsFolderSelection(
      supported
    );

    if (supported) {
      input.setAttribute(
        "webkitdirectory",
        ""
      );
    }
  }, []);

  function handleFiles(
    files: FileList | null,
    method: PhotoSelectionMethod
  ) {
    if (
      unavailable ||
      !files?.length
    ) {
      return;
    }

    onFilesSelected(
      Array.from(files),
      method
    );
  }

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();

        dragDepth.current += 1;

        if (!unavailable) {
          setIsDragging(true);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();

        event.dataTransfer.dropEffect =
          unavailable ? "none" : "copy";
      }}
      onDragLeave={(event) => {
        event.preventDefault();

        dragDepth.current = Math.max(
          0,
          dragDepth.current - 1
        );

        if (dragDepth.current === 0) {
          setIsDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();

        dragDepth.current = 0;

        setIsDragging(false);

        handleFiles(
          event.dataTransfer.files,
          "MULTIPLE_FILES"
        );
      }}
      className={[
        "rounded-xl border-2 border-dashed p-6",
        "transition-colors sm:p-10",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border",
        unavailable
          ? "opacity-70"
          : "",
      ].join(" ")}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={PHOTO_FILE_ACCEPT}
        disabled={unavailable}
        className="hidden"
        onChange={(event) => {
          handleFiles(
            event.target.files,
            "MULTIPLE_FILES"
          );

          event.target.value = "";
        }}
      />

      <input
        ref={folderInputRef}
        type="file"
        multiple
        disabled={unavailable}
        className="hidden"
        onChange={(event) => {
          handleFiles(
            event.target.files,
            "FOLDER"
          );

          event.target.value = "";
        }}
      />

      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-full bg-muted p-4">
          {isValidating ? (
            <Loader2 className="size-8 animate-spin text-primary" />
          ) : (
            <CloudUpload className="size-8 text-muted-foreground" />
          )}
        </div>

        <div className="space-y-1">
          <h3 className="font-semibold">
            {isValidating
              ? "Validating photographs..."
              : "Drag and drop passport photographs"}
          </h3>

          <p className="text-sm text-muted-foreground">
            Select multiple photographs
            or an entire folder.
          </p>

          <p className="text-xs text-muted-foreground">
            JPG, JPEG, PNG and WebP.
            Maximum 5 MB per photograph.
          </p>

          <p className="text-xs text-muted-foreground">
            Up to{" "}
            {
              PHOTO_SELECTION_LIMITS
                .MAX_FILES
            }{" "}
            photographs per batch.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            disabled={unavailable}
            onClick={() =>
              fileInputRef.current?.click()
            }
          >
            <Images className="mr-2 size-4" />

            Select photographs
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={
              unavailable ||
              !supportsFolderSelection
            }
            onClick={() =>
              folderInputRef.current?.click()
            }
          >
            <FolderOpen className="mr-2 size-4" />

            Select folder
          </Button>
        </div>

        {!supportsFolderSelection && (
          <p className="text-xs text-muted-foreground">
            Folder selection is unavailable
            in this browser. Use multiple
            photograph selection instead.
          </p>
        )}
      </div>
    </div>
  );
}