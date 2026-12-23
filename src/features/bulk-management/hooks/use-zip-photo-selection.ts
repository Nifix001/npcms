"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  extractPhotoZip,
} from "../services/extract-photo-zip";

import type {
  ZipExtractionProgress,
  ZipExtractionResult,
  ZipSelectionStatus,
} from "../types/zip-upload.types";


export function useZipPhotoSelection() {
  const controllerRef =
    useRef<AbortController | null>(null);

  const operationRef = useRef(0);

  const busyRef = useRef(false);

  const [status, setStatus] =
    useState<ZipSelectionStatus>(
      "IDLE"
    );

  const [progress, setProgress] =
    useState<ZipExtractionProgress | null>(
      null
    );

  const [result, setResult] =
    useState<ZipExtractionResult | null>(
      null
    );

  const [error, setError] =
    useState<string | null>(null);


  const extract = useCallback(
    async (
      archive: File
    ): Promise<ZipExtractionResult | null> => {
      if (busyRef.current) {
        return null;
      }

      busyRef.current = true;

      const operation =
        ++operationRef.current;

      const controller =
        new AbortController();

      controllerRef.current =
        controller;

      setStatus("EXTRACTING");

      setProgress(null);

      setResult(null);

      setError(null);

      try {
        const extracted =
          await extractPhotoZip(
            archive,
            {
              signal:
                controller.signal,

              onProgress: (value) => {
                if (
                  operationRef.current ===
                  operation
                ) {
                  setProgress(value);
                }
              },
            }
          );

        if (
          operationRef.current !==
            operation ||
          controller.signal.aborted
        ) {
          return null;
        }

        setResult(extracted);

        setStatus("COMPLETED");

        return extracted;
      } catch (error) {
        if (
          operationRef.current !==
          operation
        ) {
          return null;
        }

        if (
          controller.signal.aborted
        ) {
          setStatus("CANCELLED");

          return null;
        }

        setStatus("FAILED");

        setError(
          error instanceof Error
            ? error.message
            : "ZIP extraction failed."
        );

        return null;
      } finally {
        if (
          operationRef.current ===
          operation
        ) {
          busyRef.current = false;

          controllerRef.current = null;
        }
      }
    },
    []
  );


  const cancel = useCallback(() => {
    controllerRef.current?.abort();
  }, []);


  const reset = useCallback(() => {
    controllerRef.current?.abort();

    operationRef.current += 1;

    controllerRef.current = null;

    busyRef.current = false;

    setStatus("IDLE");

    setProgress(null);

    setResult(null);

    setError(null);
  }, []);


  useEffect(() => {
    return () => {
      operationRef.current += 1;

      controllerRef.current?.abort();
    };
  }, []);


  return {
    status,

    progress,

    result,

    error,

    isExtracting:
      status === "EXTRACTING",

    extract,

    cancel,

    reset,
  };
}