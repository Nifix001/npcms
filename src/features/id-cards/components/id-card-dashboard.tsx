"use client";

import {
  useState,
} from "react";

import Link from "next/link";

import {
  CreditCard,
  RefreshCw,
  Users,
  AlertCircle,
  Loader2,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  IdCardDashboardStatistics,
} from "./id-card-dashboard-statistics";

import {
  IdCardDashboardFiltersPanel,
} from "./id-card-dashboard-filters";

import {
  IdCardDashboardTable,
} from "./id-card-dashboard-table";

import {
  useIdCardDashboard,
  useIdCardDashboardOptions,
} from "../hooks/use-id-card-dashboard";

import type {
  IdCardDashboardAccess,
  IdCardDashboardFilters,
} from "../types/id-card-dashboard.types";

interface Props {
  access: IdCardDashboardAccess;
}

export function IdCardDashboard({
  access,
}: Props) {
  return (
    <IdCardDashboardContent
      key={access.scopeKey}
      access={access}
    />
  );
}

function IdCardDashboardContent({
  access,
}: Props) {
  const [filters, setFilters] =
    useState<IdCardDashboardFilters>({
      stateId:
        access.stateId ?? undefined,

      page: 1,

      pageSize: 20,
    });

  const dashboardQuery =
    useIdCardDashboard(
      access.scopeKey,
      filters
    );

  const optionsQuery =
    useIdCardDashboardOptions(
      access.scopeKey
    );

  const refreshing =
    dashboardQuery.isFetching ||
    optionsQuery.isFetching;

  const dashboardData =
    dashboardQuery.isError
      ? undefined
      : dashboardQuery.data;

  function refresh() {
    void Promise.all([
      dashboardQuery.refetch(),

      optionsQuery.refetch(),
    ]);
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="size-7 text-primary" />

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              ID Cards
            </h1>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage participant ID cards,
            printing, verification and
            card lifecycle.
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {access.canAccessNationally
              ? "National administration"
              : "Assigned state administration"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw
              className={`mr-2 size-4 ${
                refreshing
                  ? "animate-spin"
                  : ""
              }`}
            />

            Refresh
          </Button>

          {access.canGenerate && (
            <Link
              href="/participants"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <Users className="size-4" />

              Select Participants
            </Link>
          )}
        </div>
      </div>

      {/* Statistics */}

      <IdCardDashboardStatistics
        summary={dashboardData?.summary}
        loading={dashboardQuery.isPending}
      />

      {/* Search and filters */}

      <IdCardDashboardFiltersPanel
        filters={filters}
        options={
          optionsQuery.isError
            ? undefined
            : optionsQuery.data
        }
        fixedStateId={access.stateId}
        disabled={dashboardQuery.isFetching}
        onChange={setFilters}
      />

      {optionsQuery.isError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          Unable to load filter options.

          <Button
            variant="outline"
            size="sm"
            className="ml-3"
            onClick={() => {
              void optionsQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading state */}

      {dashboardQuery.isPending && (
        <div className="flex items-center justify-center gap-3 rounded-xl border py-16 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />

          Loading ID card records...
        </div>
      )}

      {/* Error state */}

      {dashboardQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 p-6"
        >
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="size-5" />

            <p className="font-semibold">
              Unable to load ID cards
            </p>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            {dashboardQuery.error.message}
          </p>

          <Button
            variant="outline"
            className="mt-4"
            onClick={refresh}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Real database records */}

      {dashboardData && (
        <IdCardDashboardTable
          data={dashboardData}
          canGenerate={access.canGenerate}
          busy={dashboardQuery.isFetching}
          onPageChange={(page) =>
            setFilters((previous) => ({
              ...previous,
              page,
            }))
          }
          onPageSizeChange={(pageSize) =>
            setFilters((previous) => ({
              ...previous,
              pageSize,
              page: 1,
            }))
          }
        />
      )}
    </div>
  );
}