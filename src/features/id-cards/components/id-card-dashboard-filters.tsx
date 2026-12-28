"use client";

import {
  useState,
} from "react";

import {
  Search,
  RotateCcw,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import type {
  IdCardStatus,
} from "../types/id-card.types";

import type {
  IdCardDashboardFilters,
  IdCardDashboardOptions,
} from "../types/id-card-dashboard.types";

interface Props {
  filters: IdCardDashboardFilters;

  options?: IdCardDashboardOptions;

  fixedStateId: string | null;

  disabled?: boolean;

  onChange: (
    filters: IdCardDashboardFilters
  ) => void;
}

const selectClassName =
  "h-10 w-full rounded-md border bg-background px-3 text-sm";

export function IdCardDashboardFiltersPanel({
  filters,
  options,
  fixedStateId,
  disabled = false,
  onChange,
}: Props) {
  const [search, setSearch] =
    useState(
      filters.search ?? ""
    );

  function updateFilters(
    updates: Partial<
      IdCardDashboardFilters
    >
  ) {
    onChange({
      ...filters,

      ...updates,

      page: 1,
    });
  }

  function resetFilters() {
    setSearch("");

    onChange({
      stateId:
        fixedStateId ?? undefined,

      page: 1,

      pageSize: 20,
    });
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();

          updateFilters({
            search:
              search.trim() ||
              undefined,
          });
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

          <input
            aria-label="Search ID cards"
            value={search}
            maxLength={100}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search card number, registration ID or participant name..."
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm"
          />
        </div>

        <Button
          type="submit"
          disabled={disabled}
        >
          Search
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <label
            htmlFor="card-state-filter"
            className="text-sm font-medium"
          >
            State / FCT
          </label>

          <select
            id="card-state-filter"
            value={
              fixedStateId ??
              filters.stateId ??
              ""
            }
            disabled={
              disabled ||
              Boolean(fixedStateId) ||
              !options
            }
            className={selectClassName}
            onChange={(event) =>
              updateFilters({
                stateId:
                  event.target.value ||
                  undefined,
              })
            }
          >
            {!fixedStateId && (
              <option value="">
                All States
              </option>
            )}

            {fixedStateId &&
              !options?.states.some(
                (state) =>
                  state.id === fixedStateId
              ) && (
                <option value={fixedStateId}>
                  Assigned State
                </option>
              )}

            {options?.states.map(
              (state) => (
                <option
                  key={state.id}
                  value={state.id}
                >
                  {state.name}
                </option>
              )
            )}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="card-edition-filter"
            className="text-sm font-medium"
          >
            Championship
          </label>

          <select
            id="card-edition-filter"
            value={
              filters.editionId ?? ""
            }
            disabled={
              disabled || !options
            }
            className={selectClassName}
            onChange={(event) =>
              updateFilters({
                editionId:
                  event.target.value ||
                  undefined,
              })
            }
          >
            <option value="">
              All Editions
            </option>

            {options?.editions.map(
              (edition) => (
                <option
                  key={edition.id}
                  value={edition.id}
                >
                  {edition.name}
                </option>
              )
            )}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="card-status-filter"
            className="text-sm font-medium"
          >
            Card Status
          </label>

          <select
            id="card-status-filter"
            value={filters.status ?? ""}
            disabled={disabled}
            className={selectClassName}
            onChange={(event) =>
              updateFilters({
                status:
                  (
                    event.target.value ||
                    undefined
                  ) as IdCardStatus | undefined,
              })
            }
          >
            <option value="">
              All Statuses
            </option>

            <option value="ACTIVE">
              Active
            </option>

            <option value="REVOKED">
              Revoked
            </option>

            <option value="SUPERSEDED">
              Superseded
            </option>

            <option value="EXPIRED">
              Expired
            </option>
          </select>
        </div>

        <div className="flex items-end">
          <Button
            variant="outline"
            disabled={disabled}
            className="w-full"
            onClick={resetFilters}
          >
            <RotateCcw className="mr-2 size-4" />

            Reset Filters
          </Button>
        </div>
      </div>
    </div>
  );
}