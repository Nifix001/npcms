import Link from "next/link";

import {
  Search,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";

import {
  AUDIT_MODULES,
  AUDIT_MODULE_LABELS,
  AUDIT_SEVERITIES,
  AUDIT_SEVERITY_LABELS,
} from "../constants/audit.constants";

import {
  AUDIT_QUERY_OUTCOMES,
  AUDIT_QUERY_OUTCOME_LABELS,
  AUDIT_PAGE_SIZES,
  AUDIT_QUERY_ROUTE,
} from "../constants/audit-query.constants";

import type {
  AuditQuery,
  AuditStateOption,
} from "../types/audit-query.types";

interface AuditFiltersProps {

  query: AuditQuery;

  states: AuditStateOption[];

}

const inputClassName =
  "h-10 w-full rounded-md border border-input " +
  "bg-background px-3 text-sm outline-none " +
  "focus:ring-2 focus:ring-ring";

const labelClassName =
  "mb-1.5 block text-sm font-medium";

export function AuditFilters({
  query,
  states,
}: AuditFiltersProps) {

  return (

    <form
      action={AUDIT_QUERY_ROUTE}
      method="GET"
      className="space-y-5 rounded-xl border bg-card p-5"
    >

      <div className="flex items-center gap-2">

        <SlidersHorizontal className="size-4" />

        <h2 className="font-semibold">
          Search and filters
        </h2>

      </div>

      <div>

        <label
          htmlFor="audit-search"
          className={labelClassName}
        >
          Search audit activity
        </label>

        <div className="relative">

          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

          <input
            id="audit-search"
            name="search"
            defaultValue={query.search ?? ""}
            maxLength={100}
            placeholder="Search event, state, actor or resource ID..."
            className={`${inputClassName} pl-9`}
          />

        </div>

      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div>

          <label
            htmlFor="audit-module"
            className={labelClassName}
          >
            Module
          </label>

          <select
            id="audit-module"
            name="module"
            defaultValue={query.module ?? ""}
            className={inputClassName}
          >

            <option value="">All modules</option>

            {AUDIT_MODULES.map((module) => (

              <option
                key={module}
                value={module}
              >

                {AUDIT_MODULE_LABELS[module]}

              </option>

            ))}

          </select>

        </div>

        <div>

          <label
            htmlFor="audit-state"
            className={labelClassName}
          >
            State
          </label>

          <select
            id="audit-state"
            name="stateId"
            defaultValue={query.stateId ?? ""}
            className={inputClassName}
          >

            <option value="">
              All permitted records
            </option>

            {states.map((state) => (

              <option
                key={state.id}
                value={state.id}
              >
                {state.name}
              </option>

            ))}

          </select>

        </div>

        <div>

          <label
            htmlFor="audit-outcome"
            className={labelClassName}
          >
            Outcome
          </label>

          <select
            id="audit-outcome"
            name="outcome"
            defaultValue={query.outcome ?? ""}
            className={inputClassName}
          >

            <option value="">All outcomes</option>

            {AUDIT_QUERY_OUTCOMES.map((outcome) => (

              <option
                key={outcome}
                value={outcome}
              >

                {AUDIT_QUERY_OUTCOME_LABELS[outcome]}

              </option>

            ))}

          </select>

        </div>

        <div>

          <label
            htmlFor="audit-severity"
            className={labelClassName}
          >
            Severity
          </label>

          <select
            id="audit-severity"
            name="severity"
            defaultValue={query.severity ?? ""}
            className={inputClassName}
          >

            <option value="">All severities</option>

            {AUDIT_SEVERITIES.map((severity) => (

              <option
                key={severity}
                value={severity}
              >

                {AUDIT_SEVERITY_LABELS[severity]}

              </option>

            ))}

          </select>

        </div>

        <div>

          <label
            htmlFor="audit-from"
            className={labelClassName}
          >
            Start date
          </label>

          <input
            id="audit-from"
            type="date"
            name="from"
            defaultValue={query.from ?? ""}
            className={inputClassName}
          />

        </div>

        <div>

          <label
            htmlFor="audit-to"
            className={labelClassName}
          >
            End date
          </label>

          <input
            id="audit-to"
            type="date"
            name="to"
            defaultValue={query.to ?? ""}
            className={inputClassName}
          />

        </div>

        <div>

          <label
            htmlFor="audit-actor"
            className={labelClassName}
          >
            Administrator ID
          </label>

          <input
            id="audit-actor"
            name="actorId"
            defaultValue={query.actorId ?? ""}
            placeholder="Administrator UUID"
            maxLength={36}
            className={inputClassName}
          />

        </div>

        <div>

          <label
            htmlFor="audit-page-size"
            className={labelClassName}
          >
            Records per page
          </label>

          <select
            id="audit-page-size"
            name="pageSize"
            defaultValue={query.pageSize}
            className={inputClassName}
          >

            {AUDIT_PAGE_SIZES.map((size) => (

              <option
                key={size}
                value={size}
              >
                {size} records
              </option>

            ))}

          </select>

        </div>

      </div>

      <input
        type="hidden"
        name="page"
        value="1"
      />

      <div className="flex flex-wrap items-center gap-3">

        <button
          type="submit"
          className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >

          <Search className="size-4" />

          Apply filters

        </button>

        <Link
          href={AUDIT_QUERY_ROUTE}
          className="inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-muted"
        >

          <RotateCcw className="size-4" />

          Reset filters

        </Link>

      </div>

    </form>

  );

}