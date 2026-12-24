import {
  CheckCircle2,
  FileDown,
} from "lucide-react";

import {
  EXPORT_REPORT_LABELS,
  EXPORT_FORMAT_LABELS,
} from "../constants/export.constants";

import type {
  ExportConfiguration,
  ExportConfigurationOptions,
  ExportDependentOptions,
} from "../types/export-configuration.types";

import {
  AGGREGATE_REPORT_TYPES,
} from "../constants/aggregate-export.constants";

import {
  COMPLIANCE_REPORT_TYPES,
} from "../constants/compliance-export.constants";


interface Props {
  configuration: ExportConfiguration;

  options: ExportConfigurationOptions;

  dependentOptions?: ExportDependentOptions;
}


function formatValue(
  value?: string
) {
  if (!value) {
    return "All";
  }

  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(
      /\b\w/g,
      (character) =>
        character.toUpperCase()
    );
}


export function ExportConfigurationSummary({
  configuration,
  options,
  dependentOptions,
}: Props) {
  const { filters } =
    configuration;

  const edition =
    options.editions.find(
      (item) =>
        item.id === configuration.editionId
    );

  const state =
    options.states.find(
      (item) =>
        item.id === configuration.stateId
    );

  const school =
    dependentOptions?.schools.find(
      (item) =>
        item.id === filters.schoolId
    );

  const sport =
    options.sports.find(
      (item) =>
        item.id === filters.sportId
    );

  const event =
    dependentOptions?.events.find(
      (item) =>
        item.id === filters.eventId
    );

  const details = [
    {
      label: "Report",

      value:
        EXPORT_REPORT_LABELS[
        configuration.reportType
        ],
    },

    {
      label: "Format",

      value:
        EXPORT_FORMAT_LABELS[
        configuration.fileFormat
        ],
    },

    {
      label: "Championship",

      value:
        edition?.label ??
        "Selected edition",
    },

    {
      label: "State",

      value:
        configuration.stateId
          ? state?.label ??
          "Selected state"
          : "All authorized states",
    },

    {
      label: "School",

      value:
        school?.label ??
        (filters.schoolId
          ? "Selected school"
          : "All schools"),
    },

    {
      label: "Sport",

      value:
        sport?.label ??
        "All sports",
    },

    {
      label: "Event",

      value:
        event?.label ??
        (filters.eventId
          ? "Selected event"
          : "All events"),
    },

    {
      label: "Gender",

      value:
        formatValue(filters.gender),
    },

    {
      label: "Verification",

      value:
        formatValue(
          filters.verificationStatus
        ),
    },

    {
      label: "Biometrics",

      value:
        formatValue(
          filters.biometricStatus
        ),
    },

    {
      label: "Registration from",

      value:
        filters.dateFrom ??
        "No restriction",
    },

    {
      label: "Registration to",

      value:
        filters.dateTo ??
        "No restriction",
    },
  ];

  const supportsDownload =
    configuration.fileFormat !== "PDF" &&
    (
      configuration.reportType ===
      "PARTICIPANTS" ||

      AGGREGATE_REPORT_TYPES.some(
        (report) =>
          report ===
          configuration.reportType
      ) ||

      COMPLIANCE_REPORT_TYPES.some(
        (report) =>
          report ===
          configuration.reportType
      )
    );

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="size-5 text-emerald-600" />

        <div>
          <h3 className="font-semibold">
            Configuration validated
          </h3>

          <p className="text-xs text-muted-foreground">
            Report filters and access scope have been checked.
          </p>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {details.map(
          (detail) => (
            <div key={detail.label}>
              <dt className="text-xs text-muted-foreground">
                {detail.label}
              </dt>

              <dd className="mt-1 wrap-break-word text-sm font-medium">
                {detail.value}
              </dd>
            </div>
          )
        )}
      </dl>

      <div className="flex items-start gap-2 border-t pt-4 text-xs text-muted-foreground">
        <FileDown className="size-4 shrink-0" />
        <p>
          {supportsDownload
            ? "Your report configuration is ready. Use the download section below to generate your report."
            : "File generation for this report category or format will be enabled when its generation service is connected."}
        </p>
      </div>
    </section>
  );
}