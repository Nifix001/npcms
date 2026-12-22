
"use client";

import {
  useRef,
  useState,
} from "react";

import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { useQueryClient } from "@tanstack/react-query";
import { useAdmin } from "@/providers/admin-provider";
import { importJobKeys } from "@/features/bulk-management/hooks/use-import-jobs";
import { validateRegistrationImportAction } from "../actions/import-validation.actions";
import { MAX_VALIDATION_REQUEST_BYTES } from "../constants/import-validation-run.constants";
import type { ImportValidationRunInput } from "../schemas/import-validation-run.schema";
import type { ImportValidationRunResult } from "../types/import-validation-run.types";
import { ImportValidationResults } from "./import-validation-results";

import type {
  BulkJobOptions,
} from "@/features/bulk-management/types/bulk-job-options.types";

import {
  IMPORT_PARSER_LIMITS,
} from "../constants/import-parser.constants";

import {
  useRegistrationImport,
} from "../hooks/use-registration-import";

import {
  ImportParsingProgress,
} from "./import-parsing-progress";

import {
  ImportParsingResults,
} from "./import-parsing-results";

import {
  BulkRegistrationPanel,
} from "./bulk-registration-panel";

import type {
  BulkRegistrationResult,
} from "../types/bulk-registration.types";

interface RegistrationImportPanelProps {
  options: BulkJobOptions;

  isNationalAdmin: boolean;

  assignedStateId?: string | null;

  canImport: boolean;
}

export function RegistrationImportPanel({
  options,
  isNationalAdmin,
  assignedStateId,
  canImport,
}: RegistrationImportPanelProps) {
  const [selectedStateId, setSelectedStateId] =
    useState("");

  const [dragging, setDragging] =
    useState(false);

  const [selectionError, setSelectionError] =
    useState<string | null>(null);

  const { admin } = useAdmin();
  const queryClient = useQueryClient();
  const [isValidating, setIsValidating] = useState(false);
  const [validation, setValidation] = useState<ImportValidationRunResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const validationBusy = useRef(false);

  const registrationBusy = useRef(false);

  const [isRegistering, setIsRegistering] =
    useState(false);

  const [registrationInput, setRegistrationInput] =
    useState<ImportValidationRunInput | null>(null);

  const [registrationResult, setRegistrationResult] =
    useState<BulkRegistrationResult | null>(null);

  function handleRegistrationBusyChange(
    busy: boolean
  ) {
    registrationBusy.current = busy;

    setIsRegistering(busy);
  }

  function handleRegistrationComplete(
    result: BulkRegistrationResult
  ) {
    setRegistrationResult(result);

    // The child panel retains the input for its
    // current render. The parent will clear all
    // import data when the administrator resets.
  }

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const {
    status,
    progress,
    result,
    fileName,
    parse,
    reset,
    cancel,
    isParsing,
  } = useRegistrationImport();

  const effectiveStateId =
    isNationalAdmin
      ? selectedStateId
      : assignedStateId ?? "";

  const selectedState =
    options.states.find(
      (state) =>
        state.id === effectiveStateId
    );

  const edition =
    options.currentEdition;

  const canSelectFile = Boolean(
    canImport &&
    selectedState &&
    edition &&
    !isParsing &&
    !isValidating &&
    !isRegistering
  );

  function resetImport() {
    if (
      validationBusy.current ||
      registrationBusy.current
    ) {
      return;
    }

    reset();

    setValidation(null);

    setValidationError(null);

    setRegistrationInput(null);

    setRegistrationResult(null);

    setSelectionError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleStateChange(
    stateId: string
  ) {
    if (
      validationBusy.current ||
      registrationBusy.current
    ) {
      return;
    }

    resetImport();

    setSelectedStateId(stateId);
  }
  async function handleFile(
    file: File
  ) {
    setSelectionError(null);

    if (
      !canImport ||
      !selectedState ||
      !edition ||
      isParsing ||
      validationBusy.current ||
      registrationBusy.current
    ) {
      return;
    }

    resetImport();

    if (
      !/\.(xlsx|csv)$/i.test(file.name)
    ) {
      setSelectionError(
        "Select an XLSX or CSV registration spreadsheet."
      );

      return;
    }

    if (
      file.size >
      IMPORT_PARSER_LIMITS.MAX_FILE_SIZE
    ) {
      setSelectionError(
        "The registration spreadsheet must not exceed 5 MB."
      );

      return;
    }

    if (file.size === 0) {
      setSelectionError(
        "The selected spreadsheet is empty."
      );

      return;
    }

    await parse(file, {
      stateId: selectedState.id,

      stateCode: selectedState.code,

      editionId: edition.id,

      editionYear: edition.year,
    });
  }

  function handleFiles(
    files: FileList | null
  ) {
    if (
      !files?.length ||
      validationBusy.current ||
      registrationBusy.current
    ) {
      return;
    }

    if (files.length !== 1) {
      resetImport();

      setSelectionError(
        "Select one registration spreadsheet at a time."
      );

      return;
    }

    void handleFile(files[0]);
  }

  async function handleValidate() {
    if (
      validationBusy.current ||
      registrationBusy.current ||
      validation ||
      registrationResult ||
      !canImport ||
      !selectedState ||
      !edition ||
      edition.status !== "REGISTRATION_OPEN" ||
      !result?.success ||
      !result.canProceedToValidation
    ) {
      return;
    }

    if (
      result.metadata.stateId !== selectedState.id ||
      result.metadata.editionId !== edition.id
    ) {
      setValidationError(
        "The spreadsheet belongs to a different registration context. Upload it again."
      );

      return;
    }

    setValidationError(null);

    setRegistrationInput(null);

    const payload: ImportValidationRunInput = {
      fileName: result.file.fileName,

      registration: {
        stateId: selectedState.id,

        editionId: edition.id,

        participants: result.participants,
      },
    };

    const serialized = JSON.stringify(payload);

    if (
      new TextEncoder().encode(
        JSON.stringify(serialized)
      ).byteLength >
      MAX_VALIDATION_REQUEST_BYTES
    ) {
      setValidationError(
        "The normalized records exceed the validation request limit. Split the spreadsheet into smaller batches, keeping each participant's sports together."
      );

      return;
    }

    validationBusy.current = true;

    setIsValidating(true);

    try {
      const response =
        await validateRegistrationImportAction(
          serialized
        );

      if (response.success) {
        setValidation(response.data);

        // Preserve the exact input submitted
        // for successful database validation.
        setRegistrationInput(payload);
      } else {
        setValidationError(response.error);
      }
    } catch {
      setValidationError(
        "Database validation could not be confirmed. Check the import job history before retrying."
      );
    } finally {
      validationBusy.current = false;

      setIsValidating(false);

      void queryClient.invalidateQueries({
        queryKey: importJobKeys.all(admin.id),
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Upload Registration Spreadsheet
        </CardTitle>

        <CardDescription>
          Process completed registration templates
          containing participant details and
          multiple sporting entries.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="registration-import-state"
              className="text-sm font-medium"
            >
              Registration state
            </label>

            {isNationalAdmin ? (
              <select
                id="registration-import-state"
                value={selectedStateId}
                disabled={
                  isParsing ||
                  isValidating ||
                  isRegistering ||
                  !canImport
                }
                onChange={(event) =>
                  handleStateChange(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">
                  Select registration state
                </option>

                {options.states.map(
                  (state) => (
                    <option
                      key={state.id}
                      value={state.id}
                    >
                      {state.label}
                    </option>
                  )
                )}
              </select>
            ) : (
              <div
                id="registration-import-state"
                className="flex h-10 items-center rounded-md border bg-muted/30 px-3 text-sm"
              >
                {selectedState?.label ??
                  "No assigned state"}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              Championship edition
            </p>

            <div className="flex h-10 items-center rounded-md border bg-muted/30 px-3 text-sm">
              {edition?.label ??
                "No current edition"}
            </div>
          </div>
        </div>

        {!canImport && (
          <div className="flex items-start gap-3 rounded-lg border p-3 text-sm">
            <AlertCircle className="size-5 shrink-0 text-destructive" />

            You do not have permission to
            prepare bulk registrations.
          </div>
        )}

        {!edition && (
          <div className="flex items-start gap-3 rounded-lg border p-3 text-sm">
            <AlertCircle className="size-5 shrink-0 text-muted-foreground" />

            A current championship edition
            is required.
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.csv"
          className="hidden"
          disabled={!canSelectFile}
          onChange={(event) =>
            handleFiles(event.target.files)
          }
        />

        {!isParsing && !result && (
          <div
            className={[
              "flex flex-col items-center justify-center",
              "gap-3 rounded-lg border-2 border-dashed",
              "px-4 py-10 text-center transition-colors",
              dragging && canSelectFile
                ? "border-primary bg-primary/5"
                : "border-border",
              !canSelectFile
                ? "opacity-60"
                : "",
            ].join(" ")}
            onDragOver={(event) => {
              event.preventDefault();

              if (canSelectFile) {
                setDragging(true);
              }
            }}
            onDragLeave={() =>
              setDragging(false)
            }
            onDrop={(event) => {
              event.preventDefault();

              setDragging(false);

              if (canSelectFile) {
                handleFiles(
                  event.dataTransfer.files
                );
              }
            }}
          >
            <UploadCloud className="size-10 text-muted-foreground" />

            <div>
              <p className="font-medium">
                Drag and drop your spreadsheet
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                XLSX or CSV · Maximum 5 MB
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              disabled={!canSelectFile}
              onClick={() =>
                fileInputRef.current?.click()
              }
            >
              <FileSpreadsheet className="mr-2 size-4" />

              Browse files
            </Button>

            {!selectedState && (
              <p className="text-xs text-muted-foreground">
                Select a registration state
                before uploading.
              </p>
            )}
          </div>
        )}

        {selectionError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
          >
            <AlertCircle className="size-5 shrink-0" />

            {selectionError}
          </div>
        )}

        {status === "CANCELLED" && (
          <p
            role="status"
            className="text-sm text-muted-foreground"
          >
            Spreadsheet processing was cancelled.
            You may select another file.
          </p>
        )}

        {isParsing && (
          <ImportParsingProgress
            progress={progress}
            fileName={fileName}
            onCancel={cancel}
          />
        )}

        {result &&
          !isParsing &&
          !isRegistering &&
          !registrationResult && (
            <ImportParsingResults
              result={result}
              onReset={resetImport}
              onValidate={() => void handleValidate()}
              isValidating={isValidating}
              validationComplete={Boolean(validation)}
              canValidate={Boolean(
                canImport &&
                selectedState &&
                edition?.status === "REGISTRATION_OPEN"
              )}
            />
          )}

        {isValidating && (
          <p role="status" className="text-sm text-muted-foreground">
            Checking database references, participant details, and duplicates.
            Keep this page open until validation completes.
          </p>
        )}

        {validationError && (
          <div role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
            {validationError}
          </div>
        )}

        {result?.success && result.canProceedToValidation && edition?.status !== "REGISTRATION_OPEN" && (
          <p role="status" className="text-sm text-muted-foreground">
            The championship must be open for registration before database validation can start.
          </p>
        )}

        {validation && (
          <ImportValidationResults
            key={validation.jobId}
            result={validation}
            registrationCompleted={Boolean(
              registrationResult
            )}
          />
        )}

        {validation &&
          registrationInput &&
          validation.jobStatus === "READY" &&
          validation.summary.canProceedToRegistration && (
            <BulkRegistrationPanel
              key={validation.jobId}
              validation={validation}
              input={registrationInput}
              disabled={
                isValidating ||
                isParsing ||
                !canImport
              }
              onBusyChange={
                handleRegistrationBusyChange
              }
              onComplete={
                handleRegistrationComplete
              }
            />
          )}

        {registrationResult && (
          <div className="flex justify-end border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={resetImport}
              disabled={isRegistering}
            >
              Start another import
            </Button>
          </div>
        )}

        <div className="rounded-lg bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
          Spreadsheets are parsed in your browser.
          Database validation checks the normalized
          records and retains structured import results.

          Participants are only registered after
          explicit confirmation and fresh server-side
          validation.

          The original spreadsheet is not archived
          by this workflow. Large registration batches
          may need to be split into smaller files.
        </div>
      </CardContent>
    </Card>
  );
}
