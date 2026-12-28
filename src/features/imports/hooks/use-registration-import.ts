"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ImportParsingContext,
  ImportParserProgress,
  ImportParserResult,
} from "../types/import-parser.types";

export type RegistrationImportStatus =
  | "IDLE"
  | "PARSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export function useRegistrationImport() {
  const [status, setStatus] =
    useState<RegistrationImportStatus>(
      "IDLE"
    );

  const [progress, setProgress] =
    useState<ImportParserProgress | null>(
      null
    );

  const [result, setResult] =
    useState<ImportParserResult | null>(
      null
    );

  const [fileName, setFileName] =
    useState<string | null>(null);

  const controllerRef =
    useRef<AbortController | null>(
      null
    );

const operationRef = useRef(0);

const invalidateOperation =
  useCallback(() => {
    operationRef.current++;

    controllerRef.current?.abort();

    controllerRef.current = null;
  }, []);

useEffect(() => {
  return invalidateOperation;
}, [invalidateOperation]);

  const reset = useCallback(() => {
    operationRef.current++;

    controllerRef.current?.abort();

    controllerRef.current = null;

    setStatus("IDLE");

    setProgress(null);

    setResult(null);

    setFileName(null);
  }, []);

  const cancel = useCallback(() => {
    operationRef.current++;

    controllerRef.current?.abort();

    controllerRef.current = null;

    setProgress(null);

    setResult(null);

    setStatus("CANCELLED");
  }, []);

  const parse = useCallback(
    async (
      file: File,

      context: ImportParsingContext
    ) => {
      controllerRef.current?.abort();

      const controller =
        new AbortController();

      controllerRef.current =
        controller;

      const operation =
        ++operationRef.current;

      setStatus("PARSING");

      setResult(null);

      setFileName(file.name);

      setProgress({
        stage: "READING_FILE",

        processed: 0,

        total: 1,

        message:
          "Preparing spreadsheet...",
      });

      try {
        const {
          parseRegistrationImport,
        } = await import(
          "../services/registration-import-parser"
        );

        if (
          operation !== operationRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        const parsed =
          await parseRegistrationImport(
            file,
            {
              context,

              signal:
                controller.signal,

              onProgress: (value) => {
                if (
                  operation ===
                    operationRef.current &&
                  !controller.signal.aborted
                ) {
                  setProgress(value);
                }
              },
            }
          );

        if (
          operation !== operationRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        setResult(parsed);

        setStatus(
          parsed.success
            ? "COMPLETED"
            : "FAILED"
        );
      } catch {
        if (
          operation !== operationRef.current
        ) {
          return;
        }

        if (controller.signal.aborted) {
          setStatus("CANCELLED");
          return;
        }

        setResult({
          success: false,

          error:
            "The registration spreadsheet could not be processed.",

          issues: [
            {
              code: "PARSING_FAILED",

              severity: "ERROR",

              message:
                "The registration spreadsheet could not be processed.",
            },
          ],
        });

        setStatus("FAILED");
      } finally {
        if (
          operation ===
          operationRef.current
        ) {
          controllerRef.current = null;
        }
      }
    },
    []
  );

  return {
    status,

    progress,

    result,

    fileName,

    parse,

    reset,

    cancel,

    isParsing:
      status === "PARSING",
  };
}
