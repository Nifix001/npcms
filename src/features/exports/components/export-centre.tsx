"use client";

import {
  useState,
} from "react";

import {
  Users,
  School,
  MapPin,
  Trophy,
  ShieldCheck,
  Fingerprint,
  FileCheck,
  ChartColumn,
  FileDown,
  Info,
} from "lucide-react";

import type {
  LucideIcon,
} from "lucide-react";

import {
  EXPORT_REPORT_TYPES,
  EXPORT_REPORT_LABELS,
  EXPORT_REPORT_DESCRIPTIONS,
  EXPORT_FILE_FORMATS,
  EXPORT_FORMAT_LABELS,
} from "../constants/export.constants";

import type {
  ExportReportType,
  ExportFileFormat,
} from "../types/export-job.types";

import {
  ExportJobHistory,
} from "./export-job-history";

import {
  ExportConfigurationForm,
} from "./export-configuration-form";


const REPORT_ICONS: Record<
  ExportReportType,
  LucideIcon
> = {
  PARTICIPANTS: Users,

  SCHOOLS: School,

  STATES: MapPin,

  SPORTS: Trophy,

  VERIFICATION: ShieldCheck,

  BIOMETRIC_COMPLIANCE: Fingerprint,

  DOCUMENT_COMPLIANCE: FileCheck,

  NATIONAL_SUMMARY: ChartColumn,
};


interface Props {
  scopeKey: string;

  canCreate: boolean;

  canExportNationally: boolean;
}


export function ExportCentre({
  scopeKey,
  canCreate,
  canExportNationally,
}: Props) {
  const [
    selectedReport,
    setSelectedReport,
  ] = useState<ExportReportType>(
    "PARTICIPANTS"
  );

  const [
    selectedFormat,
    setSelectedFormat,
  ] = useState<ExportFileFormat>(
    "XLSX"
  );

  const availableReports =
    EXPORT_REPORT_TYPES.filter(
      (report) =>
        report !== "NATIONAL_SUMMARY" ||
        canExportNationally
    );

  const SelectedIcon =
    REPORT_ICONS[selectedReport];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Export Centre
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Generate and manage championship reports.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4" />

          {canExportNationally
            ? "National access"
            : "State-restricted access"}
        </div>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            Report Categories
          </h2>

          <p className="text-sm text-muted-foreground">
            Select the report you want to configure.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {availableReports.map(
            (report) => {
              const Icon =
                REPORT_ICONS[report];

              const isSelected =
                selectedReport === report;

              return (
                <button
                  key={report}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSelectedReport(
                      report
                    )
                  }
                  className={[
                    "space-y-3 rounded-xl border bg-card p-4 text-left",
                    "transition-colors hover:border-primary/60",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-primary ring-1 ring-primary"
                      : "border-border",
                  ].join(" ")}
                >
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold">
                      {
                        EXPORT_REPORT_LABELS[
                        report
                        ]
                      }
                    </h3>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {
                        EXPORT_REPORT_DESCRIPTIONS[
                        report
                        ]
                      }
                    </p>
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      <section className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-3 text-primary">
            <SelectedIcon className="size-5" />
          </div>

          <div>
            <h2 className="font-semibold">
              {
                EXPORT_REPORT_LABELS[
                selectedReport
                ]
              }
            </h2>

            <p className="text-xs text-muted-foreground">
              Report configuration
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">
            Export format
          </p>

          <div className="grid grid-cols-3 gap-3">
            {EXPORT_FILE_FORMATS.map(
              (format) => (
                <button
                  key={format}
                  type="button"
                  aria-pressed={
                    selectedFormat === format
                  }
                  onClick={() =>
                    setSelectedFormat(
                      format
                    )
                  }
                  className={[
                    "flex items-center justify-center gap-2",
                    "rounded-lg border p-3 text-sm",
                    "transition-colors",
                    selectedFormat === format
                      ? "border-primary bg-primary/5 text-primary"
                      : "hover:bg-muted",
                  ].join(" ")}
                >
                  <FileDown className="size-4" />

                  {
                    EXPORT_FORMAT_LABELS[
                    format
                    ]
                  }
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

          {canCreate ? (
            <ExportConfigurationForm
              key={[
                scopeKey,
                selectedReport,
                selectedFormat,
              ].join(":")}
              scopeKey={scopeKey}
              reportType={selectedReport}
              fileFormat={selectedFormat}
            />
          ) : (
            <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4">
              <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

              <div className="space-y-1">
                <p className="text-sm font-medium">
                  View-only access
                </p>

                <p className="text-xs text-muted-foreground">
                  Your account does not have permission
                  to generate reports.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <ExportJobHistory
        scopeKey={scopeKey}
        canCreate={canCreate}
      />
    </div>
  );
}