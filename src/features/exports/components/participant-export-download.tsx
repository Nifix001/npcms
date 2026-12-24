"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Download,
  Loader2,
  Columns3,
  ShieldCheck,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  PARTICIPANT_EXPORT_COLUMNS,
  DEFAULT_PARTICIPANT_EXPORT_COLUMNS,
} from "../constants/participant-export.constants";

import type {
  ParticipantExportColumnKey,
} from "../constants/participant-export.constants";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";


interface Props {
  configuration: ExportConfiguration;
}


export function ParticipantExportDownload({
  configuration,
}: Props) {
  const [columns, setColumns] =
    useState<ParticipantExportColumnKey[]>(
      DEFAULT_PARTICIPANT_EXPORT_COLUMNS
    );

  const [
    includeSportEntries,
    setIncludeSportEntries,
  ] = useState(true);

  const [
    confirmed,
    setConfirmed,
  ] = useState(false);

  const [
    isDownloading,
    setIsDownloading,
  ] = useState(false);

  const busyRef = useRef(false);

  const isExcel =
    configuration.fileFormat === "XLSX";

  const supportedFormat =
    isExcel ||
    configuration.fileFormat === "CSV";


  function toggleColumn(
    key: ParticipantExportColumnKey
  ) {
    const definition =
      PARTICIPANT_EXPORT_COLUMNS.find(
        (column) =>
          column.key === key
      );

    if (definition?.required) {
      return;
    }

    setConfirmed(false);

    setColumns((previous) =>
      previous.includes(key)
        ? previous.filter(
            (column) => column !== key
          )
        : [...previous, key]
    );
  }


  async function downloadReport() {
    if (
      busyRef.current ||
      !confirmed ||
      !supportedFormat
    ) {
      return;
    }

    busyRef.current = true;

    setIsDownloading(true);

    try {
      const response = await fetch(
        "/api/exports/participants",
        {
          method: "POST",

          credentials: "same-origin",

          cache: "no-store",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            configuration,

            columns,

            includeSportEntries:
              isExcel &&
              includeSportEntries,
          }),
        }
      );

      if (!response.ok) {
        const result =
          await response.json()
            .catch(() => null);

        throw new Error(
          result?.error ??
          "Report generation failed."
        );
      }

      const blob =
        await response.blob();

      const disposition =
        response.headers.get(
          "content-disposition"
        );

      const fileName =
        disposition?.match(
          /filename="([^"]+)"/
        )?.[1] ??
        `NPCMS_Participants.${
          isExcel ? "xlsx" : "csv"
        }`;

      const url =
        URL.createObjectURL(blob);

      const anchor =
        document.createElement("a");

      try {
        anchor.href = url;

        anchor.download = fileName;

        document.body.appendChild(
          anchor
        );

        anchor.click();
      } finally {
        anchor.remove();

        window.setTimeout(
          () => URL.revokeObjectURL(url),
          1000
        );
      }

      const recordCount =
        response.headers.get(
          "x-export-record-count"
        );

      toast.success(
        recordCount !== null
          ? `Report generated: ${recordCount} participant records.`
          : "Participant report generated."
      );

      setConfirmed(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to generate report."
      );
    } finally {
      busyRef.current = false;

      setIsDownloading(false);
    }
  }


  if (
    configuration.reportType !==
    "PARTICIPANTS"
  ) {
    return null;
  }

  if (!supportedFormat) {
    return (
      <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
        Participant PDF generation will be
        enabled in Phase 3.8.6.
      </div>
    );
  }


  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-3 text-primary">
          <Columns3 className="size-5" />
        </div>

        <div>
          <h3 className="font-semibold">
            Select Export Columns
          </h3>

          <p className="text-xs text-muted-foreground">
            Choose the information to include
            in your participant report.
          </p>
        </div>
      </div>

      <fieldset
        disabled={isDownloading}
        className="space-y-4"
      >
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setColumns(
                PARTICIPANT_EXPORT_COLUMNS.map(
                  (column) => column.key
                )
              );

              setConfirmed(false);
            }}
          >
            Select all
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setColumns(
                DEFAULT_PARTICIPANT_EXPORT_COLUMNS
              );

              setConfirmed(false);
            }}
          >
            Reset defaults
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setColumns([
                "registrationId",
              ]);

              setConfirmed(false);
            }}
          >
            Clear optional columns
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PARTICIPANT_EXPORT_COLUMNS.map(
            (column) => (
              <label
                key={column.key}
                className="flex items-center gap-3 rounded-lg border p-3 text-sm"
              >
                <input
                  type="checkbox"

                  checked={
                    columns.includes(
                      column.key
                    )
                  }

                  disabled={
                    column.required ||
                    isDownloading
                  }

                  onChange={() =>
                    toggleColumn(
                      column.key
                    )
                  }

                  className="size-4 accent-primary"
                />

                <span>
                  {column.label}

                  {column.required && (
                    <span className="ml-1 text-xs text-muted-foreground">
                      Required
                    </span>
                  )}
                </span>
              </label>
            )
          )}
        </div>

        {isExcel && (
          <label className="flex items-start gap-3 rounded-lg border p-4">
            <input
              type="checkbox"

              checked={
                includeSportEntries
              }

              onChange={(event) => {
                setIncludeSportEntries(
                  event.target.checked
                );

                setConfirmed(false);
              }}

              className="mt-1 size-4 accent-primary"
            />

            <div>
              <p className="text-sm font-medium">
                Include separate Sport Entries worksheet
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Display each participant's matching
                sport and championship event entries
                on a separate worksheet.
              </p>
            </div>
          </label>
        )}

        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

          <div className="space-y-3">
            <p className="text-sm font-medium">
              Confidential participant information
            </p>

            <p className="text-xs leading-relaxed text-muted-foreground">
              This report contains personal information.
              Download only the columns necessary for
              authorized championship administration.
            </p>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"

                checked={confirmed}

                onChange={(event) =>
                  setConfirmed(
                    event.target.checked
                  )
                }

                className="mt-0.5 size-4 accent-primary"
              />

              <span>
                I confirm that this export is
                required for authorized administrative use.
              </span>
            </label>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          {columns.length} of{" "}
          {PARTICIPANT_EXPORT_COLUMNS.length} columns selected
        </p>

        <Button
          type="button"

          disabled={
            !confirmed ||
            isDownloading
          }

          onClick={() =>
            void downloadReport()
          }
        >
          {isDownloading ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Download className="mr-2 size-4" />
          )}

          {isDownloading
            ? "Generating report..."
            : `Download ${
                isExcel ? "Excel" : "CSV"
              }`}
        </Button>
      </div>
    </section>
  );
}