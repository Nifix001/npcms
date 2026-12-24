"use client";

import {
  useState,
} from "react";

import type {
  ReactNode,
} from "react";

import {
  Filter,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  useExportConfigurationOptions,
  useExportDependentOptions,
  useValidateExportConfiguration,
} from "../hooks/use-export-configuration";

import {
  exportConfigurationSchema,
} from "../schemas/export-configuration.schema";

import {
  PARTICIPANT_FILTER_REPORTS,
} from "../types/export-configuration.types";

import type {
  ExportConfiguration,
  ExportRecordFilters,
  ExportConfigurationOptions,
} from "../types/export-configuration.types";

import type {
  ExportReportType,
  ExportFileFormat,
} from "../types/export-job.types";

import {
  ExportConfigurationSummary,
} from "./export-configuration-summary";

import {
  ParticipantExportDownload,
} from "./participant-export-download";

import {
  AggregateExportDownload,
} from "./aggregate-export-download";

import {
  AGGREGATE_REPORT_TYPES,
} from "../constants/aggregate-export.constants";

import {
  ComplianceExportDownload,
} from "./compliance-export-download";

import {
  COMPLIANCE_REPORT_TYPES,
} from "../constants/compliance-export.constants";

import {
  PdfExportDownload,
} from "./pdf-export-download";

interface Props {
  scopeKey: string;

  reportType: ExportReportType;

  fileFormat: ExportFileFormat;
}


const INPUT_CLASS =
  "h-10 w-full rounded-md border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";


function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium">
        {label}
      </span>

      {children}
    </label>
  );
}


function ConfigurationFields({
  scopeKey,
  reportType,
  fileFormat,
  options,
}: Props & {
  options: ExportConfigurationOptions;
}) {
  const defaultEditionId =
    options.editions.find(
      (edition) =>
        edition.isCurrent
    )?.id ??
    options.editions[0]?.id ??
    "";

  const [editionId, setEditionId] =
    useState(defaultEditionId);

  const [stateId, setStateId] =
    useState<string | null>(
      options.assignedStateId
    );

  const [filters, setFilters] =
    useState<ExportRecordFilters>(
      {}
    );

  const [
    validatedConfiguration,
    setValidatedConfiguration,
  ] = useState<ExportConfiguration | null>(
    null
  );

  const supportsAdvancedFilters =
    PARTICIPANT_FILTER_REPORTS.includes(
      reportType
    );

  const isNationalSummary =
    reportType === "NATIONAL_SUMMARY";

  const effectiveStateId =
    isNationalSummary
      ? null
      : stateId;

  const dependentOptions =
    useExportDependentOptions(
      scopeKey,
      {
        editionId,

        stateId: effectiveStateId,

        sportId:
          filters.sportId ?? null,
      }
    );

  const validation =
    useValidateExportConfiguration();


  function updateFilter<
    K extends keyof ExportRecordFilters
  >(
    key: K,
    value: ExportRecordFilters[K]
  ) {
    setValidatedConfiguration(null);

    setFilters((previous) => {
      const next = {
        ...previous,
      };

      if (value === undefined) {
        delete next[key];
      } else {
        next[key] = value;
      }

      if (key === "sportId") {
        delete next.eventId;
      }

      return next;
    });
  }


  function resetFilters() {
    setFilters({});

    setEditionId(
      defaultEditionId
    );

    setStateId(
      options.assignedStateId
    );

    setValidatedConfiguration(null);

    validation.reset();
  }


  async function handleValidate() {
    setValidatedConfiguration(null);

    const result =
      exportConfigurationSchema.safeParse({
        editionId,

        stateId: effectiveStateId,

        reportType,

        fileFormat,

        filters:
          supportsAdvancedFilters
            ? filters
            : {},
      });

    if (!result.success) {
      toast.error(
        result.error.issues[0]?.message ??
        "Invalid report configuration."
      );

      return;
    }

    try {
      const validated =
        await validation.mutateAsync(
          result.data
        );

      setValidatedConfiguration(
        validated
      );

      toast.success(
        "Report configuration validated."
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Configuration validation failed."
      );
    }
  }


  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />

          <h3 className="font-semibold">
            Report Filters
          </h3>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={validation.isPending}
          onClick={resetFilters}
        >
          <RotateCcw className="mr-2 size-4" />

          Reset
        </Button>
      </div>

      <fieldset
        disabled={validation.isPending}
        className="space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Championship edition">
            <select
              className={INPUT_CLASS}
              value={editionId}
              onChange={(event) => {
                setEditionId(
                  event.target.value
                );

                updateFilter(
                  "eventId",
                  undefined
                );
              }}
            >
              <option value="">
                Select championship
              </option>

              {options.editions.map(
                (edition) => (
                  <option
                    key={edition.id}
                    value={edition.id}
                  >
                    {edition.label}
                    {edition.isCurrent
                      ? " — Current"
                      : ""}
                  </option>
                )
              )}
            </select>
          </Field>

          <Field label="State">
            <select
              className={INPUT_CLASS}
              value={
                effectiveStateId ?? ""
              }
              disabled={
                !options.canExportNationally ||
                isNationalSummary
              }
              onChange={(event) => {
                setStateId(
                  event.target.value ||
                  null
                );

                updateFilter(
                  "schoolId",
                  undefined
                );
              }}
            >
              {options.canExportNationally && (
                <option value="">
                  All authorized states
                </option>
              )}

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
          </Field>
        </div>

        {supportsAdvancedFilters && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="School">
              <select
                className={INPUT_CLASS}
                value={
                  filters.schoolId ?? ""
                }
                disabled={
                  !effectiveStateId ||
                  dependentOptions.isFetching
                }
                onChange={(event) =>
                  updateFilter(
                    "schoolId",
                    event.target.value ||
                    undefined
                  )
                }
              >
                <option value="">
                  {!effectiveStateId
                    ? "Select a state first"
                    : "All schools"}
                </option>

                {dependentOptions.data?.schools.map(
                  (school) => (
                    <option
                      key={school.id}
                      value={school.id}
                    >
                      {school.label}
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field label="Sport">
              <select
                className={INPUT_CLASS}
                value={
                  filters.sportId ?? ""
                }
                onChange={(event) =>
                  updateFilter(
                    "sportId",
                    event.target.value ||
                    undefined
                  )
                }
              >
                <option value="">
                  All sports
                </option>

                {options.sports.map(
                  (sport) => (
                    <option
                      key={sport.id}
                      value={sport.id}
                    >
                      {sport.label}
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field label="Championship event">
              <select
                className={INPUT_CLASS}
                value={
                  filters.eventId ?? ""
                }
                disabled={
                  !filters.sportId ||
                  dependentOptions.isFetching
                }
                onChange={(event) =>
                  updateFilter(
                    "eventId",
                    event.target.value ||
                    undefined
                  )
                }
              >
                <option value="">
                  {!filters.sportId
                    ? "Select a sport first"
                    : "All events"}
                </option>

                {dependentOptions.data?.events.map(
                  (event) => (
                    <option
                      key={event.id}
                      value={event.id}
                    >
                      {event.label}
                    </option>
                  )
                )}
              </select>
            </Field>

            <Field label="Gender">
              <select
                className={INPUT_CLASS}
                value={
                  filters.gender ?? ""
                }
                onChange={(event) =>
                  updateFilter(
                    "gender",

                    (
                      event.target.value ||
                      undefined
                    ) as ExportRecordFilters["gender"]
                  )
                }
              >
                <option value="">
                  All genders
                </option>

                <option value="MALE">
                  Male
                </option>

                <option value="FEMALE">
                  Female
                </option>
              </select>
            </Field>

            <Field label="Verification status">
              <select
                className={INPUT_CLASS}
                value={
                  filters.verificationStatus ??
                  ""
                }
                onChange={(event) =>
                  updateFilter(
                    "verificationStatus",

                    (
                      event.target.value ||
                      undefined
                    ) as ExportRecordFilters["verificationStatus"]
                  )
                }
              >
                <option value="">
                  All statuses
                </option>

                <option value="PENDING">
                  Pending
                </option>

                <option value="VERIFIED">
                  Verified
                </option>

                <option value="REJECTED">
                  Rejected
                </option>
              </select>
            </Field>

            <Field label="Biometric status">
              <select
                className={INPUT_CLASS}
                value={
                  filters.biometricStatus ??
                  ""
                }
                onChange={(event) =>
                  updateFilter(
                    "biometricStatus",

                    (
                      event.target.value ||
                      undefined
                    ) as ExportRecordFilters["biometricStatus"]
                  )
                }
              >
                <option value="">
                  All statuses
                </option>

                <option value="ENROLLED">
                  Enrolled
                </option>

                <option value="NOT_ENROLLED">
                  Not enrolled
                </option>

                <option value="EXEMPTED">
                  Exempted
                </option>
              </select>
            </Field>

            <Field label="Registration from">
              <input
                type="date"
                className={INPUT_CLASS}
                value={
                  filters.dateFrom ?? ""
                }
                max={
                  filters.dateTo
                }
                onChange={(event) =>
                  updateFilter(
                    "dateFrom",
                    event.target.value ||
                    undefined
                  )
                }
              />
            </Field>

            <Field label="Registration to">
              <input
                type="date"
                className={INPUT_CLASS}
                value={
                  filters.dateTo ?? ""
                }
                min={
                  filters.dateFrom
                }
                onChange={(event) =>
                  updateFilter(
                    "dateTo",
                    event.target.value ||
                    undefined
                  )
                }
              />
            </Field>
          </div>
        )}
      </fieldset>

      {dependentOptions.isError && (
        <div className="space-y-2">
          <p className="text-sm text-destructive">
            School or event options could not be loaded.
          </p>

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void dependentOptions.refetch()
            }
          >
            Retry
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          {
            Object.values(filters).filter(
              Boolean
            ).length
          } advanced filters selected
        </p>

        <Button
          disabled={
            !editionId ||
            validation.isPending ||
            dependentOptions.isFetching
          }
          onClick={() =>
            void handleValidate()
          }
        >
          {validation.isPending ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <ShieldCheck className="mr-2 size-4" />
          )}

          Validate Configuration
        </Button>
      </div>

      {validatedConfiguration && (
  <div className="space-y-5">
    <ExportConfigurationSummary
      configuration={
        validatedConfiguration
      }

      options={options}

      dependentOptions={
        dependentOptions.data
      }
    />

    {validatedConfiguration.fileFormat ===
    "PDF" ? (
      <PdfExportDownload
        key={JSON.stringify(
          validatedConfiguration
        )}

        configuration={
          validatedConfiguration
        }
      />
    ) : (
      <>
        {validatedConfiguration.reportType ===
          "PARTICIPANTS" && (
          <ParticipantExportDownload
            key={JSON.stringify(
              validatedConfiguration
            )}

            configuration={
              validatedConfiguration
            }
          />
        )}

        {AGGREGATE_REPORT_TYPES.some(
          (report) =>
            report ===
            validatedConfiguration.reportType
        ) && (
          <AggregateExportDownload
            key={JSON.stringify(
              validatedConfiguration
            )}

            configuration={
              validatedConfiguration
            }
          />
        )}

        {COMPLIANCE_REPORT_TYPES.some(
          (report) =>
            report ===
            validatedConfiguration.reportType
        ) && (
          <ComplianceExportDownload
            key={JSON.stringify(
              validatedConfiguration
            )}

            configuration={
              validatedConfiguration
            }
          />
        )}
      </>
    )}
  </div>
)}
    </div>
  );
}


export function ExportConfigurationForm(
  props: Props
) {
  const query =
    useExportConfigurationOptions(
      props.scopeKey
    );

  if (query.isPending) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />

        Loading report configuration...
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-3 py-6">
        <p className="text-sm text-destructive">
          Report configuration could not be loaded.
        </p>

        <Button
          variant="outline"
          onClick={() =>
            void query.refetch()
          }
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <ConfigurationFields
      key={[
        props.scopeKey,
        props.reportType,
        props.fileFormat,
      ].join(":")}
      {...props}
      options={query.data}
    />
  );
}