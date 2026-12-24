"use client";

import {
  useRef,
  useState,
} from "react";

import {
  Download,
  Loader2,
  ShieldCheck,
  ClipboardCheck,
  Fingerprint,
  FileWarning,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  COMPLIANCE_REPORT_TYPES,
  COMPLIANCE_REPORT_LABELS,
  COMPLIANCE_REPORT_COLUMNS,
} from "../constants/compliance-export.constants";

import type {
  ComplianceReportType,
} from "../types/compliance-export.types";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";

interface Props {
  configuration: ExportConfiguration;
}

const REPORT_DESCRIPTIONS: Record<
  ComplianceReportType,
  string
> = {
  VERIFICATION:
    "Review participant verification status and outstanding registration document requirements.",

  BIOMETRIC_COMPLIANCE:
    "Review participant biometric enrolment statuses without exposing fingerprint information.",

  DOCUMENT_COMPLIANCE:
    "Identify participants with missing passport photographs or signed registration forms.",
};

const REPORT_ICONS = {
  VERIFICATION:
    ClipboardCheck,

  BIOMETRIC_COMPLIANCE:
    Fingerprint,

  DOCUMENT_COMPLIANCE:
    FileWarning,
};

export function ComplianceExportDownload({
  configuration,
}: Props) {
  const reportType =
    configuration.reportType as ComplianceReportType;

  const supportedReport =
    COMPLIANCE_REPORT_TYPES.some(
      (report) =>
        report === reportType
    );

  const supportsOutstandingFilter =
    reportType !== "BIOMETRIC_COMPLIANCE";

  const [
    outstandingOnly,
    setOutstandingOnly,
  ] = useState(
    reportType === "DOCUMENT_COMPLIANCE"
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
        "/api/exports/compliance",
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

            outstandingOnly:
              supportsOutstandingFilter &&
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
          "Compliance report generation failed."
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

      const recordCount =
        response.headers.get(
          "x-export-record-count"
        );

      toast.success(
        recordCount !== null
          ? `Compliance report generated with ${recordCount} participant records.`
          : "Compliance report generated."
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
        PDF compliance reports will be
        available in Phase 3.8.6.
      </div>
    );
  }

  const Icon =
    REPORT_ICONS[reportType];

  const columns =
    COMPLIANCE_REPORT_COLUMNS[
      reportType
    ];

  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-3 text-primary">
          <Icon className="size-5" />
        </div>

        <div>
          <h3 className="font-semibold">
            {COMPLIANCE_REPORT_LABELS[
              reportType
            ]}
          </h3>

          <p className="mt-1 text-xs text-muted-foreground">
            {REPORT_DESCRIPTIONS[
              reportType
            ]}
          </p>
        </div>
      </div>

      {supportsOutstandingFilter && (
        <div className="space-y-3 rounded-lg border p-4">
          <h4 className="text-sm font-medium">
            Report Coverage
          </h4>

          <label className="flex items-start gap-3">
            <input
              type="radio"

              name={`coverage-${reportType}`}

              checked={!outstandingOnly}

              disabled={isDownloading}

              onChange={() => {
                setOutstandingOnly(false);

                setConfirmed(false);
              }}

              className="mt-1 size-4 accent-primary"
            />

            <div>
              <p className="text-sm font-medium">
                All matching participants
              </p>

              <p className="text-xs text-muted-foreground">
                Include all participants matching
                the selected report filters.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3">
            <input
              type="radio"

              name={`coverage-${reportType}`}

              checked={outstandingOnly}

              disabled={isDownloading}

              onChange={() => {
                setOutstandingOnly(true);

                setConfirmed(false);
              }}

              className="mt-1 size-4 accent-primary"
            />

            <div>
              <p className="text-sm font-medium">
                Outstanding requirements only
              </p>

              <p className="text-xs text-muted-foreground">
                {reportType === "VERIFICATION"
                  ? "Include participants who are not verified."
                  : "Include participants missing at least one required document."}
              </p>
            </div>
          </label>
        </div>
      )}

      {reportType ===
        "BIOMETRIC_COMPLIANCE" && (
          <div className="rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground">
            Use the biometric status filter in the
            report configuration to select specific
            enrolment statuses. Raw fingerprint
            information is never included.
          </div>
        )}

      <div className="space-y-3">
        <h4 className="text-sm font-medium">
          Included Report Columns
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

      {isExcel && (
        <div className="space-y-2 rounded-lg border p-4">
          <h4 className="text-sm font-medium">
            Included Worksheets
          </h4>

          {[
            "Compliance Summary",

            "Participant Compliance",

            "Verification Distribution",

            ...(
              reportType !== "DOCUMENT_COMPLIANCE"
                ? ["Biometric Distribution"]
                : []
            ),
          ].map((sheet) => (
            <div
              key={sheet}

              className="rounded-md bg-muted/40 px-3 py-2 text-xs"
            >
              {sheet}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />

        <div className="space-y-3">
          <p className="text-sm font-medium">
            Confidential Compliance Information
          </p>

          <p className="text-xs leading-relaxed text-muted-foreground">
            This report contains participant
            registration and compliance information.
            It must only be used for authorized
            championship administration.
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
          {outstandingOnly &&
          supportsOutstandingFilter
            ? "Outstanding requirements only"
            : "All matching participants"}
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