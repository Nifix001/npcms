"use client";

import {
  useState,
} from "react";

import {
  Users,
  School,
  Map,
  Trophy,
  ShieldCheck,
  Fingerprint,
  Files,
  ChartNoAxesCombined,
  FileSpreadsheet,
  FileText,
  File,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Download,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  EXPORT_REPORT_LABELS,
  EXPORT_REPORT_DESCRIPTIONS,
} from "../constants/export.constants";

import {
  useExportOverview,
} from "../hooks/use-export-overview";

import {
  ExportOverviewCards,
} from "./export-overview-cards";

import {
  ExportOverviewPanel,
} from "./export-overview-panel";

import {
  ExportCentreNavigation,
} from "./export-centre-navigation";

import {
  ExportConfigurationForm,
} from "./export-configuration-form";

import {
  ExportJobHistory,
} from "./export-job-history";

import type {
  ExportCentreTab,
} from "./export-centre-navigation";

import type {
  ExportReportType,
  ExportFileFormat,
} from "../types/export-job.types";

interface Props {
  scopeKey: string;
  canCreate: boolean;
  canExportNationally: boolean;
}

const reportCards = [
  {
    type: "PARTICIPANTS",
    icon: Users,
    iconClass:
      "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    type: "SCHOOLS",
    icon: School,
    iconClass:
      "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    type: "STATES",
    icon: Map,
    iconClass:
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    type: "SPORTS",
    icon: Trophy,
    iconClass:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    type: "VERIFICATION",
    icon: ShieldCheck,
    iconClass:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    type: "BIOMETRIC_COMPLIANCE",
    icon: Fingerprint,
    iconClass:
      "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  },
  {
    type: "DOCUMENT_COMPLIANCE",
    icon: Files,
    iconClass:
      "bg-orange-500/10 text-orange-600 dark:text-orange-400",
  },
  {
    type: "NATIONAL_SUMMARY",
    icon: ChartNoAxesCombined,
    iconClass:
      "bg-primary/10 text-primary",
  },
] as const;

const formatCards = [
  {
    value: "XLSX" as const,
    label: "Excel Workbook",
    description: "Structured worksheets",
    extension: ".xlsx",
    icon: FileSpreadsheet,
    iconClass:
      "text-emerald-600 dark:text-emerald-400",
  },
  {
    value: "CSV" as const,
    label: "CSV File",
    description: "Portable tabular data",
    extension: ".csv",
    icon: FileText,
    iconClass:
      "text-blue-600 dark:text-blue-400",
  },
  {
    value: "PDF" as const,
    label: "PDF Document",
    description: "Printable reports",
    extension: ".pdf",
    icon: File,
    iconClass:
      "text-red-600 dark:text-red-400",
  },
];

export function ExportCentre({
  scopeKey,
  canCreate,
  canExportNationally,
}: Props) {
  const [activeTab, setActiveTab] =
    useState<ExportCentreTab>(
      "overview"
    );

  const [selectedReport, setSelectedReport] =
    useState<ExportReportType>(
      "PARTICIPANTS"
    );

  const [selectedFormat, setSelectedFormat] =
    useState<ExportFileFormat>(
      "XLSX"
    );

  const overviewQuery =
    useExportOverview(scopeKey);

  const availableReports =
    reportCards.filter(
      (report) =>
        report.type !== "NATIONAL_SUMMARY" ||
        canExportNationally
    );

  const effectiveReport =
    selectedReport === "NATIONAL_SUMMARY" &&
    !canExportNationally
      ? "PARTICIPANTS"
      : selectedReport;

  const effectiveTab =
    activeTab === "generate" && !canCreate
      ? "overview"
      : activeTab;

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Export Centre
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Generate, manage and download secure
            championship reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={overviewQuery.isFetching}
            onClick={() => {
              void overviewQuery.refetch();
            }}
          >
            <RefreshCw
              className={`mr-2 size-4 ${
                overviewQuery.isFetching
                  ? "animate-spin"
                  : ""
              }`}
            />

            Refresh
          </Button>

          {canCreate && (
            <Button
              type="button"
              onClick={() =>
                setActiveTab("generate")
              }
            >
              <Download className="mr-2 size-4" />

              New Export
            </Button>
          )}
        </div>
      </header>

      {/* LIVE STATISTICS */}

      <ExportOverviewCards
        statistics={
          overviewQuery.data?.statistics
        }
        isLoading={
          overviewQuery.isPending
        }
      />

      {overviewQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="size-5 shrink-0 text-destructive" />

            <div>
              <p className="text-sm font-medium">
                Unable to load export statistics
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {overviewQuery.error.message}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              void overviewQuery.refetch()
            }
          >
            Try again
          </Button>
        </div>
      )}

      {/* NAVIGATION */}

      <ExportCentreNavigation
        activeTab={effectiveTab}
        canCreate={canCreate}
        onChange={setActiveTab}
      />

      {/* OVERVIEW */}

      <section
        hidden={effectiveTab !== "overview"}
        aria-label="Export overview"
      >
        {overviewQuery.data ? (
          <ExportOverviewPanel
            overview={overviewQuery.data}
            canCreate={canCreate}
            onGenerate={() =>
              setActiveTab("generate")
            }
            onViewHistory={() =>
              setActiveTab("history")
            }
          />
        ) : overviewQuery.isPending ? (
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="h-80 animate-pulse rounded-xl border bg-muted/40" />

            <div className="h-80 animate-pulse rounded-xl border bg-muted/40" />
          </div>
        ) : null}
      </section>

      {/* GENERATE REPORT */}

      {canCreate && (
        <section
          hidden={effectiveTab !== "generate"}
          aria-label="Generate report"
        >
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">
                  1. Select Report Category
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Choose the type of championship
                  information you want to export.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {availableReports.map((report) => {
                  const Icon = report.icon;

                  const active =
                    effectiveReport === report.type;

                  return (
                    <button
                      key={report.type}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedReport(
                          report.type
                        )
                      }
                      className={`flex min-h-36 flex-col gap-3 rounded-xl border bg-card p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? "border-primary ring-1 ring-primary"
                          : "hover:border-primary/50 hover:bg-muted/20"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <div
                          className={`rounded-lg p-2.5 ${report.iconClass}`}
                        >
                          <Icon className="size-5" />
                        </div>

                        {active && (
                          <CheckCircle2 className="size-5 text-primary" />
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-semibold">
                          {
                            EXPORT_REPORT_LABELS[
                              report.type
                            ]
                          }
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {
                            EXPORT_REPORT_DESCRIPTIONS[
                              report.type
                            ]
                          }
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FORMAT SELECTION */}

            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">
                  2. Select File Format
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Choose the preferred output format.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {formatCards.map((format) => {
                  const Icon = format.icon;

                  const active =
                    selectedFormat === format.value;

                  return (
                    <button
                      key={format.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedFormat(
                          format.value
                        )
                      }
                      className={`flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        active
                          ? "border-primary ring-1 ring-primary"
                          : "hover:border-primary/50"
                      }`}
                    >
                      <Icon
                        className={`size-8 shrink-0 ${format.iconClass}`}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {format.label}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {format.description}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {format.extension}
                        </p>
                      </div>

                      {active && (
                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* REPORT CONFIGURATION */}

            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">
                  3. Configure and Generate
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Select the championship edition,
                  authorized state scope and report filters.
                </p>
              </div>

              <ExportConfigurationForm
                key={`${scopeKey}:${effectiveReport}:${selectedFormat}`}
                scopeKey={scopeKey}
                reportType={effectiveReport}
                fileFormat={selectedFormat}
              />
            </div>
          </div>
        </section>
      )}

      {/* EXPORT HISTORY */}

      <section
        hidden={effectiveTab !== "history"}
        aria-label="Export history"
      >
        <ExportJobHistory
          scopeKey={scopeKey}
          canCreate={canCreate}
        />
      </section>
    </div>
  );
}