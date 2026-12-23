"use client";

import {
  Loader2,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  BulkJobOptions,
} from "../types/bulk-job-options.types";

import type {
  PhotoMatchingImportJob,
} from "../types/photo-matching.types";

interface PhotoMatchingContextProps {
  options: BulkJobOptions;

  stateId: string;

  importJobId: string;

  importJobs: PhotoMatchingImportJob[];

  isLoading: boolean;

  onStateChange: (stateId: string) => void;

  onImportJobChange: (jobId: string) => void;

  onLoad: () => void;
}

export function PhotoMatchingContext({
  options,
  stateId,
  importJobId,
  importJobs,
  isLoading,
  onStateChange,
  onImportJobChange,
  onLoad,
}: PhotoMatchingContextProps) {
  const edition = options.currentEdition;

  const canLoad =
    Boolean(stateId) &&
    Boolean(edition) &&
    !isLoading;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h3 className="font-semibold">
          Participant matching context
        </h3>

        <p className="mt-1 text-sm text-muted-foreground">
          Select the state and optionally associate
          an existing registration import.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-medium">
            State
          </span>

          <select
            value={stateId}
            disabled={
              isLoading ||
              options.states.length === 1
            }
            onChange={(event) =>
              onStateChange(event.target.value)
            }
            className="h-10 w-full rounded-md border bg-background px-3"
          >
            <option value="">
              Select state
            </option>

            {options.states.map((state) => (
              <option
                key={state.id}
                value={state.id}
              >
                {state.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-2 text-sm">
          <span className="font-medium">
            Championship edition
          </span>

          <input
            readOnly
            value={
              edition?.label ??
              "No current edition"
            }
            className="h-10 w-full rounded-md border bg-muted px-3"
          />
        </label>
      </div>

      <label className="block space-y-2 text-sm">
        <span className="font-medium">
          Registration import (optional)
        </span>

        <select
          value={importJobId}
          disabled={isLoading}
          onChange={(event) =>
            onImportJobChange(
              event.target.value
            )
          }
          className="h-10 w-full rounded-md border bg-background px-3"
        >
          <option value="">
            Registration ID matching only
          </option>

          {importJobId &&
            !importJobs.some(
              (job) => job.id === importJobId
            ) && (
              <option value={importJobId}>
                Linked registration import
              </option>
            )}

          {importJobs.map((job) => (
            <option
              key={job.id}
              value={job.id}
            >
              {job.fileName}
            </option>
          ))}
        </select>

        <p className="text-xs text-muted-foreground">
          Load participants to retrieve available
          registration imports for this state.
          Selecting an import enables Excel
          filename matching.
        </p>
      </label>

      <Button
        type="button"
        disabled={!canLoad}
        onClick={onLoad}
      >
        {isLoading ? (
          <Loader2 className="mr-2 size-4 animate-spin" />
        ) : (
          <Search className="mr-2 size-4" />
        )}

        {isLoading
          ? "Loading participants..."
          : "Load participants and match photographs"}
      </Button>
    </section>
  );
}