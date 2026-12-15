
"use client";

import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  BULK_JOB_STATUSES,
  BULK_JOB_STATUS_LABELS,
} from "../constants/bulk-management.constants";

import type {
  BulkJobFilters,
  BulkJobStatus,
} from "../types/bulk-management.types";

export interface JobFilterOption {
  id: string;
  label: string;
}

interface JobHistoryFiltersProps {
  filters: BulkJobFilters;
  onChange: (filters: BulkJobFilters) => void;
  states?: JobFilterOption[];
  editions?: JobFilterOption[];
  showStateFilter?: boolean;
}

export function JobHistoryFilters({
  filters,
  onChange,
  states = [],
  editions = [],
  showStateFilter = false,
}: JobHistoryFiltersProps) {
  function update(values: Partial<BulkJobFilters>) {
    onChange({
      ...filters,
      ...values,
      page: 1,
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {showStateFilter && states.length > 0 && (
        <Select
          value={filters.stateId ?? "all"}
          onValueChange={(value) =>
            update({
              stateId:
                typeof value === "string" && value !== "all"
                  ? value
                  : undefined,
            })
          }
        >
          <SelectTrigger
            aria-label="Filter by state"
            className="w-full sm:w-44"
          >
            <SelectValue placeholder="All states" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">
              All states
            </SelectItem>

            {states.map((state) => (
              <SelectItem
                key={state.id}
                value={state.id}
              >
                {state.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {editions.length > 0 && (
        <Select
          value={filters.editionId ?? "all"}
          onValueChange={(value) =>
            update({
              editionId:
                typeof value === "string" && value !== "all"
                  ? value
                  : undefined,
            })
          }
        >
          <SelectTrigger
            aria-label="Filter by edition"
            className="w-full sm:w-44"
          >
            <SelectValue placeholder="All editions" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">
              All editions
            </SelectItem>

            {editions.map((edition) => (
              <SelectItem
                key={edition.id}
                value={edition.id}
              >
                {edition.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={filters.status ?? "all"}
        onValueChange={(value) =>
          update({
            status: value === "all"
              ? undefined
              : value as BulkJobStatus,
          })
        }
      >
        <SelectTrigger
          aria-label="Filter by job status"
          className="w-full sm:w-48"
        >
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="all">
            All statuses
          </SelectItem>

          {BULK_JOB_STATUSES.map((status) => (
            <SelectItem
              key={status}
              value={status}
            >
              {BULK_JOB_STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="outline"
        onClick={() =>
          onChange({
            page: 1,
            pageSize: filters.pageSize,
          })
        }
      >
        <RotateCcw className="mr-2 size-4" />
        Reset filters
      </Button>
    </div>
  );
}
