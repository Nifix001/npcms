"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Download,
  Loader2,
  ChartNoAxesCombined,
  ShieldCheck,
  FileSpreadsheet,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  AGGREGATE_REPORT_TYPES,
  AGGREGATE_REPORT_LABELS,
  AGGREGATE_EXPORT_COLUMNS,
} from "../constants/aggregate-export.constants";

import type {
  AggregateReportType,
} from "../types/aggregate-export.types";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";

interface Props {
  configuration: ExportConfiguration;
}

const REPORT_DESCRIPTIONS: Record<
  AggregateReportType,
  string
> = {
  SCHOOLS:
    "Registration, verification, biometric and sports participation statistics grouped by school.",

  STATES:
    "Championship participation and compliance statistics grouped by state.",

  SPORTS:
    "Unique participants, participating schools, states and championship events grouped by sport.",

  NATIONAL_SUMMARY:
    "Consolidated national championship participation and compliance statistics.",
};

export function AggregateExportDownload({
  configuration,
}: Props) {
  const [confirmed, setConfirmed] =
    useState(false);

  const [isDownloading, setIsDownloading] =
    useState(false);

  const busyRef = useRef(false);

  const reportType =
    configuration.reportType as AggregateReportType;

  const supportedReport =
    AGGREGATE_REPORT_TYPES.some(
      (report) => report === reportType
    );

  const isExcel =
    configuration.fileFormat === "XLSX";

  const supportedFormat =
    isExcel ||
    configuration.fileFormat === "CSV";

  async function downloadReport() {
    if (
      busyRef.current ||
      !confirmed ||
      !supportedReport ||
      !supportedFormat
    ) {
      return;
    }

    busyRef.current = true;

    setIsDownloading(true);

    try {
      const response = await fetch(
        "/api/exports/aggregate",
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
        `NPCMS_${reportType}.${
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
          () =>
            URL.revokeObjectURL(url),
          1000
        );
      }

      const count =
        response.headers.get(
          "x-export-record-count"
        );

      toast.success(
        count !== null
          ? `Report generated successfully with ${count} report rows.`
          : "Report generated successfully."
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

  if (!supportedReport) {
    return null;
  }

  if (!supportedFormat) {
    return (
      <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
        PDF reports will be available
        in Phase 3.8.6.
      </div>
    );
  }

  const columns =
    AGGREGATE_EXPORT_COLUMNS[reportType];

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-3 text-primary">
          <ChartNoAxesCombined className="size-5" />
        </div>

        <div>
          <h3 className="font-semibold">
            {AGGREGATE_REPORT_LABELS[reportType]}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {REPORT_DESCRIPTIONS[reportType]}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-medium">
          Included report columns
        </h4>

        <div className="flex flex-wrap gap-2">
          {columns.map((column) => (
            <span
              key={column}
              className="rounded-md border bg-muted/30 px-3 py-1.5 text-xs"
            >
              {column}
            </span>
          ))}
        </div>
      </div>

      {reportType === "NATIONAL_SUMMARY" &&
        isExcel && (
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" />

              <h4 className="text-sm font-medium">
                Included worksheets
              </h4>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {[
                "Report Information",
                "National Summary",
                "State Participation",
                "School Participation",
                "Sports Participation",
              ].map((sheet) => (
                <div
                  key={sheet}
                  className="rounded-md bg-muted/40 px-3 py-2 text-xs"
                >
                  {sheet}
                </div>
              ))}
            </div>
          </div>
        )}

      {reportType === "NATIONAL_SUMMARY" &&
        !isExcel && (
          <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            CSV contains national summary metrics only.
            Select Excel to include detailed school,
            state and sport worksheets.
          </p>
        )}

      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

        <div className="space-y-3">
          <p className="text-sm font-medium">
            Administrative report
          </p>

          <p className="text-xs text-muted-foreground">
            This report contains aggregate championship
            statistics. Individual participant identities
            are not included.
          </p>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"

              checked={confirmed}

              disabled={isDownloading}

              onChange={(event) =>
                setConfirmed(
                  event.target.checked
                )
              }

              className="mt-0.5 size-4 accent-primary"
            />

            <span>
              I confirm that this report is required
              for authorized administrative use.
            </span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          {isExcel
            ? "Excel workbook"
            : "CSV document"}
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