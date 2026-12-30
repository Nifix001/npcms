"use client";

import {
  CalendarDays,
  MapPin,
  RotateCcw,
  LockKeyhole,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import type {
  DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

import type {
  DashboardFilterOptions,
} from "../types/dashboard-filter-options.types";

import {
  DASHBOARD_EDITION_STATUS_LABELS,
} from "../constants/dashboard-analytics.constants";

import {
  areDashboardFiltersEqual,
  getInitialDashboardFilters,
  getSelectedDashboardState,
} from "../utils/dashboard-filters.utils";

interface DashboardAnalyticsFiltersProps {
  options: DashboardFilterOptions;

  filters: DashboardAnalyticsFilters;

  onChange: (
    filters: DashboardAnalyticsFilters
  ) => void;

  disabled?: boolean;
}

const SELECT_CLASS =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function DashboardAnalyticsFiltersPanel({
  options,
  filters,
  onChange,
  disabled = false,
}: DashboardAnalyticsFiltersProps) {
  const defaultFilters =
    getInitialDashboardFilters(options);

  const isDefault =
    areDashboardFiltersEqual(
      filters,
      defaultFilters
    );

  const assignedState =
    getSelectedDashboardState(
      filters,
      options
    );

  const currentEdition =
    options.editions.find(
      (edition) => edition.isCurrent
    );

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>
              Dashboard filters
            </CardTitle>

            <CardDescription>
              Select the championship and
              geographical scope for live statistics.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || isDefault}
            onClick={() => {
              onChange(defaultFilters);
            }}
          >
            <RotateCcw
              className="size-4"
              aria-hidden="true"
            />

            Reset filters
          </Button>
        </div>
      </CardHeader>

      <CardContent className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="dashboard-edition"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <CalendarDays
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />

            Championship edition
          </label>

          <select
            id="dashboard-edition"
            className={SELECT_CLASS}
            value={filters.editionId ?? ""}
            disabled={disabled}
            onChange={(event) => {
              onChange({
                ...filters,

                editionId:
                  event.target.value || null,
              });
            }}
          >
            <option value="">
              {currentEdition
                ? `Current — ${currentEdition.name}`
                : "No current championship"}
            </option>

            {options.editions.map(
              (edition) => (
                <option
                  key={edition.id}
                  value={edition.id}
                >
                  {edition.name}
                  {" — "}
                  {
                    DASHBOARD_EDITION_STATUS_LABELS[
                      edition.status
                    ]
                  }
                </option>
              )
            )}
          </select>

          <p className="text-xs text-muted-foreground">
            Select a previous edition to review
            its operational statistics.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="dashboard-state"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <MapPin
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />

            State
          </label>

          {options.canSelectState ? (
            <>
              <select
                id="dashboard-state"
                className={SELECT_CLASS}
                value={filters.stateId ?? ""}
                disabled={disabled}
                onChange={(event) => {
                  onChange({
                    ...filters,

                    stateId:
                      event.target.value || null,
                  });
                }}
              >
                <option value="">
                  All states and FCT
                </option>

                {options.states.map(
                  (state) => (
                    <option
                      key={state.id}
                      value={state.id}
                    >
                      {state.name}

                      {!state.isActive
                        ? " (Inactive)"
                        : ""}
                    </option>
                  )
                )}
              </select>

              <p className="text-xs text-muted-foreground">
                View national statistics or
                focus on an individual state.
              </p>
            </>
          ) : (
            <>
              <div className="relative">
                <input
                  id="dashboard-state"
                  className={`${SELECT_CLASS} pr-10`}
                  value={
                    assignedState?.name ??
                    "Assigned state unavailable"
                  }
                  readOnly
                  aria-readonly="true"
                />

                <LockKeyhole
                  className="pointer-events-none absolute right-3 top-3 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Your dashboard is restricted
                to your assigned state.
              </p>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}