
"use client";

import { useState } from "react";

import {
  Download,
  FileSpreadsheet,
  Loader2,
  ShieldCheck,
  Info,
  CalendarDays,
  MapPin,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import {
  useRegistrationTemplate,
} from "../hooks/use-registration-template";

import type {
  TemplateDownloadStage,
} from "../hooks/use-registration-template";

import type {
  BulkJobOptions,
} from "@/features/bulk-management/types/bulk-job-options.types";

interface RegistrationTemplateDownloadProps {
  options: BulkJobOptions;

  isNationalAdmin: boolean;

  assignedStateId?: string | null;

  canDownload: boolean;
}

const WORKBOOK_SHEETS = [
  "Instructions",
  "Participants",
  "Sport Entries",
  "Schools",
  "Sports & Events",
  "Sport Requirements",
  "Reference Data",
];

export function RegistrationTemplateDownload({
  options,
  isNationalAdmin,
  assignedStateId,
  canDownload,
}: RegistrationTemplateDownloadProps) {
  const [selectedStateId, setSelectedStateId] =
    useState("");

  const [stage, setStage] =
    useState<TemplateDownloadStage | null>(
      null
    );

  const download =
    useRegistrationTemplate({
      onStageChange: setStage,
    });

  const effectiveStateId = isNationalAdmin
    ? selectedStateId
    : assignedStateId ?? "";

  const selectedState =
    options.states.find(
      (state) =>
        state.id === effectiveStateId
    );

  const edition =
    options.currentEdition;

  const isPending =
    download.isPending;

  const isReady = Boolean(
    canDownload &&
      selectedState &&
      edition &&
      !isPending
  );

  function handleDownload() {
    if (
      !canDownload ||
      !selectedState ||
      !edition ||
      isPending
    ) {
      return;
    }

    download.mutate({
      stateId: selectedState.id,
      editionId: edition.id,
    });
  }

  function handleStateChange(
    stateId: string
  ) {
    setSelectedStateId(stateId);
    setStage(null);
    download.reset();
  }

  const buttonLabel = isPending
    ? stage === "FETCHING"
      ? "Retrieving reference data..."
      : "Generating Excel workbook..."
    : "Download Registration Template";

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="size-6" />
            </div>

            <div>
              <CardTitle className="text-lg">
                Registration Template
              </CardTitle>

              <CardDescription className="mt-1">
                Download a state-specific Excel
                workbook for bulk participant
                registration.
              </CardDescription>
            </div>
          </div>

          <Badge variant="outline">
            Version 2.0
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="template-edition"
              className="text-sm font-medium"
            >
              Championship Edition
            </label>

            <div
              id="template-edition"
              className="flex min-h-10 items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm"
            >
              <CalendarDays className="size-4 shrink-0 text-muted-foreground" />

              <span>
                {edition?.label ??
                  "No current edition available"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="template-state"
              className="text-sm font-medium"
            >
              Registration State
            </label>

            {isNationalAdmin ? (
              <select
                id="template-state"
                value={selectedStateId}
                disabled={
                  isPending || !canDownload
                }
                onChange={(event) =>
                  handleStateChange(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <option value="">
                  Select a state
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
                id="template-state"
                className="flex min-h-10 items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm"
              >
                <MapPin className="size-4 shrink-0 text-muted-foreground" />

                <span>
                  {selectedState?.label ??
                    "Assigned state unavailable"}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border bg-muted/20 p-4">
          <p className="mb-3 text-sm font-semibold">
            Included worksheets
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            {WORKBOOK_SHEETS.map(
              (sheet) => (
                <div
                  key={sheet}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />

                  {sheet}
                </div>
              )
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
          <Info className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" />

          <div className="space-y-1 text-sm">
            <p className="font-medium">
              Register multiple sports per
              participant
            </p>

            <p className="text-muted-foreground">
              Enter each participant once and
              use their temporary reference
              in the Sport Entries worksheet.
              Passport filenames can also be
              supplied for later photograph
              matching.
            </p>
          </div>
        </div>

        {!edition && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-amber-500/20 bg-amber-500/5 p-3 text-sm"
          >
            <AlertCircle className="size-4 shrink-0 text-amber-600" />

            <span>
              A current championship edition
              must be configured before
              downloading a template.
            </span>
          </div>
        )}

        {!canDownload && (
          <p className="text-sm text-muted-foreground">
            You do not have permission to
            download registration templates.
          </p>
        )}

        {download.isError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />

            <span>
              {download.error.message}
            </span>
          </div>
        )}

        {download.isSuccess && (
          <div
            role="status"
            className="space-y-2 rounded-md border border-emerald-500/20 bg-emerald-500/5 p-3"
          >
            <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />

              Workbook generated
            </p>

            <p className="text-xs text-muted-foreground">
              {download.data.schoolCount} schools
              {" · "}
              {download.data.sportCount} sports
              {" · "}
              {download.data.eventCount} events
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" />

            Authorized state reference data
          </div>

          <Button
            type="button"
            disabled={!isReady}
            onClick={handleDownload}
            className="gap-2"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}

            {buttonLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
