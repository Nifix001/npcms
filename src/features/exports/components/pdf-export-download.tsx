"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Download,
  FileText,
  Loader2,
  ShieldCheck,
  Printer,
} from "lucide-react";

import { toast } from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  EXPORT_REPORT_LABELS,
} from "../constants/export.constants";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";

import type {
  PdfPageOrientation,
} from "../types/pdf-export.types";

interface Props {
  configuration: ExportConfiguration;
}

export function PdfExportDownload({
  configuration,
}: Props) {
  const [
    orientation,
    setOrientation,
  ] = useState<PdfPageOrientation>(
    "landscape"
  );

  const supportsOutstanding =
    configuration.reportType ===
      "VERIFICATION" ||
    configuration.reportType ===
      "DOCUMENT_COMPLIANCE";

  const [
    outstandingOnly,
    setOutstandingOnly,
  ] = useState(
    configuration.reportType ===
      "DOCUMENT_COMPLIANCE"
  );

  const [
    confirmed,
    setConfirmed,
  ] = useState(false);

  const [
    isDownloading,
    setIsDownloading,
  ] = useState(false);

  const busyRef = useRef(false);

  const hasUnsupportedFilters =
    Boolean(
      configuration.filters.sportId ||
      configuration.filters.eventId
    );

  async function downloadPdf() {
    if (
      busyRef.current ||
      !confirmed ||
      hasUnsupportedFilters
    ) {
      return;
    }

    busyRef.current = true;

    setIsDownloading(true);

    try {
      const response = await fetch(
        "/api/exports/pdf",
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

            orientation,

            outstandingOnly:
              supportsOutstanding &&
              outstandingOnly,
          }),
        }
      );

      if (!response.ok) {
        const result =
          await response.json()
            .catch(() => null);

        throw new Error(
          result?.error ??
          "PDF generation failed."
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
        "NPCMS_Report.pdf";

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
          () =>
            URL.revokeObjectURL(url),
          1000
        );
      }

      toast.success(
        "PDF report generated successfully."
      );

      setConfirmed(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to generate PDF report."
      );
    } finally {
      busyRef.current = false;

      setIsDownloading(false);
    }
  }

  if (
    configuration.fileFormat !== "PDF"
  ) {
    return null;
  }

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-red-500/10 p-3 text-red-600 dark:text-red-400">
          <FileText className="size-6" />
        </div>

        <div>
          <h3 className="font-semibold">
            PDF Report
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {
              EXPORT_REPORT_LABELS[
                configuration.reportType
              ]
            }
          </p>
        </div>
      </div>

      {hasUnsupportedFilters && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-400">
          Remove sport and event filters
          before generating this PDF, or
          select Excel for detailed
          sport-filtered participant exports.
        </div>
      )}

      <fieldset
        disabled={isDownloading}

        className="space-y-5"
      >
        <div className="space-y-3">
          <h4 className="text-sm font-medium">
            Page Orientation
          </h4>

          <div className="grid grid-cols-2 gap-3">
            {(
              [
                "portrait",
                "landscape",
              ] as const
            ).map((value) => (
              <button
                key={value}

                type="button"

                aria-pressed={
                  orientation === value
                }

                onClick={() => {
                  setOrientation(value);

                  setConfirmed(false);
                }}

                className={`flex flex-col items-center gap-3 rounded-lg border p-4 transition-colors ${
                  orientation === value
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                }`}
              >
                <div
                  className={`rounded-sm border-2 border-current ${
                    value === "portrait"
                      ? "h-14 w-10"
                      : "h-10 w-14"
                  }`}
                />

                <span className="text-sm font-medium capitalize">
                  {value}
                </span>
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Landscape is recommended for
            reports containing multiple
            table columns.
          </p>
        </div>

        {supportsOutstanding && (
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">
              Report Coverage
            </h4>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"

                name="pdf-coverage"

                checked={!outstandingOnly}

                onChange={() => {
                  setOutstandingOnly(false);

                  setConfirmed(false);
                }}

                className="accent-primary"
              />

              All matching participants
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"

                name="pdf-coverage"

                checked={outstandingOnly}

                onChange={() => {
                  setOutstandingOnly(true);

                  setConfirmed(false);
                }}

                className="accent-primary"
              />

              Outstanding requirements only
            </label>
          </div>
        )}

        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <Printer className="size-4 text-primary" />

            <h4 className="text-sm font-medium">
              Print Settings
            </h4>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">
                Paper Size
              </p>

              <p className="font-medium">
                A4
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Orientation
              </p>

              <p className="font-medium capitalize">
                {orientation}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Page Numbers
              </p>

              <p className="font-medium">
                Enabled
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Table Headers
              </p>

              <p className="font-medium">
                Repeated
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

          <div className="space-y-3">
            <p className="text-sm font-medium">
              Confidential Administrative Report
            </p>

            <p className="text-xs text-muted-foreground">
              Downloaded reports must be
              stored and distributed only
              for authorized championship
              administration.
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
                I confirm that this PDF is
                required for authorized
                administrative use.
              </span>
            </label>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          PDF · A4 · {orientation}
        </p>

        <Button
          type="button"

          disabled={
            !confirmed ||
            isDownloading ||
            hasUnsupportedFilters
          }

          onClick={() =>
            void downloadPdf()
          }
        >
          {isDownloading ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Download className="mr-2 size-4" />
          )}

          {isDownloading
            ? "Generating PDF..."
            : "Download PDF"}
        </Button>
      </div>
    </section>
  );
}