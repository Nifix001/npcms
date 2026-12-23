"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  PHOTO_SELECTION_LIMITS,
} from "../constants/photo-selection.constants";

import type {
  PhotoSelectionMethod,
  PhotoSelectionProgress,
  PhotoSelectionSummary,
  SelectedPhoto,
} from "../types/photo-selection.types";

import {
  validatePhotoFile,
} from "../utils/photo-file-validation";

function applyDuplicateValidation(
  photos: SelectedPhoto[]
): SelectedPhoto[] {
  const counts = new Map<string, number>();

  for (const photo of photos) {
    if (!photo.matchingKey) {
      continue;
    }

    counts.set(
      photo.matchingKey,
      (counts.get(photo.matchingKey) ?? 0) + 1
    );
  }

  return photos.map((photo) => {
    const issues = photo.issues.filter(
      (issue) =>
        issue.code !== "DUPLICATE_FILENAME"
    );

    if (
      photo.matchingKey &&
      (counts.get(photo.matchingKey) ?? 0) > 1
    ) {
      issues.push({
        code: "DUPLICATE_FILENAME",

        message:
          "Another selected photograph has the same filename.",
      });
    }

    return {
      ...photo,

      issues,

      status:
        issues.length > 0
          ? "INVALID"
          : "VALID",
    };
  });
}

export function usePhotoSelection() {
  const [photos, setPhotos] =
    useState<SelectedPhoto[]>([]);

  const [
    selectionMethod,
    setSelectionMethod,
  ] = useState<PhotoSelectionMethod | null>(
    null
  );

  const [isValidating, setIsValidating] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [progress, setProgress] =
    useState<PhotoSelectionProgress>({
      processedFiles: 0,

      totalFiles: 0,
    });

  const photosRef =
    useRef<SelectedPhoto[]>([]);

  const busyRef = useRef(false);

  const operationRef = useRef(0);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      operationRef.current += 1;

      busyRef.current = false;

      photosRef.current = [];
    };
  }, []);

  const updatePhotos = useCallback(
    (nextPhotos: SelectedPhoto[]) => {
      const validated =
        applyDuplicateValidation(nextPhotos);

      photosRef.current = validated;

      setPhotos(validated);
    },
    []
  );

  const addFiles = useCallback(
    async (
      files: File[],
      method: PhotoSelectionMethod =
        "MULTIPLE_FILES"
    ) => {
      if (
        busyRef.current ||
        files.length === 0
      ) {
        return;
      }

      setError(null);

      const existing = photosRef.current;

      if (
        existing.length + files.length >
        PHOTO_SELECTION_LIMITS.MAX_FILES
      ) {
        setError(
          `A batch cannot contain more than ${PHOTO_SELECTION_LIMITS.MAX_FILES} photographs.`
        );

        return;
      }

      const existingBytes =
        existing.reduce(
          (total, photo) =>
            total + photo.size,
          0
        );

      const incomingBytes =
        files.reduce(
          (total, file) =>
            total + file.size,
          0
        );

      if (
        existingBytes + incomingBytes >
        PHOTO_SELECTION_LIMITS.MAX_TOTAL_SIZE
      ) {
        setError(
          "The combined photograph selection exceeds 500 MB."
        );

        return;
      }

      const operation =
        ++operationRef.current;

      const isCurrent = () =>
        mountedRef.current &&
        operationRef.current === operation;

      busyRef.current = true;

      setIsValidating(true);

      setProgress({
        processedFiles: 0,

        totalFiles: files.length,
      });

      const incoming: SelectedPhoto[] = [];

      try {
        for (
          let index = 0;
          index < files.length;
          index += 1
        ) {
          if (!isCurrent()) {
            return;
          }

          const file = files[index];

          const validation =
            await validatePhotoFile(file);

          if (!isCurrent()) {
            return;
          }

          incoming.push({
            id: crypto.randomUUID(),

            file,

            originalFilename: file.name,

            matchingKey:
              validation.matchingKey,

            size: file.size,

            status:
              validation.issues.length > 0
                ? "INVALID"
                : "VALID",

            metadata:
              validation.metadata,

            issues:
              validation.issues,
          });

          setProgress({
            processedFiles: index + 1,

            totalFiles: files.length,
          });

          // Yield periodically to the browser.
          if ((index + 1) % 5 === 0) {
            await new Promise<void>(
              (resolve) =>
                setTimeout(resolve, 0)
            );
          }
        }

        if (!isCurrent()) {
          return;
        }

        updatePhotos([
          ...photosRef.current,
          ...incoming,
        ]);

        setSelectionMethod(
          existing.length === 0
            ? method
            : "MULTIPLE_FILES"
        );
      } catch {
        if (isCurrent()) {
          setError(
            "The photograph selection could not be processed."
          );
        }
      } finally {
        if (isCurrent()) {
          busyRef.current = false;

          setIsValidating(false);
        }
      }
    },
    [updatePhotos]
  );

  const removePhoto = useCallback(
    (id: string) => {
      if (busyRef.current) {
        return;
      }

      updatePhotos(
        photosRef.current.filter(
          (photo) => photo.id !== id
        )
      );
    },
    [updatePhotos]
  );

  const removeInvalidPhotos =
    useCallback(() => {
      if (busyRef.current) {
        return;
      }

      updatePhotos(
        photosRef.current.filter(
          (photo) =>
            photo.status === "VALID"
        )
      );
    }, [updatePhotos]);

  const cancelValidation =
    useCallback(() => {
      operationRef.current += 1;

      busyRef.current = false;

      setIsValidating(false);

      setProgress({
        processedFiles: 0,

        totalFiles: 0,
      });

      setError(null);
    }, []);

  const clearSelection =
    useCallback(() => {
      operationRef.current += 1;

      busyRef.current = false;

      photosRef.current = [];

      setPhotos([]);

      setError(null);

      setIsValidating(false);

      setSelectionMethod(
        null
      );

      setProgress({
        processedFiles: 0,

        totalFiles: 0,
      });
    }, []);

  const validPhotos = useMemo(
    () =>
      photos.filter(
        (photo) =>
          photo.status === "VALID"
      ),
    [photos]
  );

  const summary =
    useMemo<PhotoSelectionSummary>(
      () => ({
        totalFiles: photos.length,

        validFiles: validPhotos.length,

        invalidFiles:
          photos.length -
          validPhotos.length,

        duplicateFiles:
          photos.filter((photo) =>
            photo.issues.some(
              (issue) =>
                issue.code ===
                "DUPLICATE_FILENAME"
            )
          ).length,

        totalBytes:
          photos.reduce(
            (total, photo) =>
              total + photo.size,
            0
          ),

        validBytes:
          validPhotos.reduce(
            (total, photo) =>
              total + photo.size,
            0
          ),
      }),
      [photos, validPhotos]
    );

  return {
    photos,

    validPhotos,

    summary,

    selectionMethod,

    isValidating,

    progress,

    error,

    addFiles,

    removePhoto,

    removeInvalidPhotos,

    cancelValidation,

    clearSelection,
  };
}