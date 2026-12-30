"use client";

import { useState } from "react";

import {
  AlertCircle,
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Skeleton,
} from "@/components/ui/skeleton";

import type {
  DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

import type {
  DashboardAdministratorRole,
} from "../types/dashboard-filter-options.types";

import {
  useDashboardFilterOptions,
} from "../hooks/use-dashboard-filter-options";

import {
  normalizeDashboardFilters,
  getSelectedDashboardEdition,
} from "../utils/dashboard-filters.utils";

import {
  DashboardAnalyticsFiltersPanel,
} from "./dashboard-analytics-filters";

import {
  DashboardAnalyticsSkeleton,
} from "./dashboard-analytics-skeleton";

import {
  LiveDashboardAnalytics,
} from "./live-dashboard-analytics";

import {
  LiveDashboardCompliance,
} from "./live-dashboard-compliance";
import { LiveRegistrationTrends } from "./live-registration-trends";

import {
  LiveDashboardParticipation,
} from "./live-dashboard-participation";

import {
  LiveDashboardOperations,
} from "./live-dashboard-operations";

interface DashboardAnalyticsContainerProps {
  administratorId: string;

  administratorRole:
  DashboardAdministratorRole;

  assignedStateId?: string | null;
}

export function DashboardAnalyticsContainer({
  administratorId,
  administratorRole,
  assignedStateId = null,
}: DashboardAnalyticsContainerProps) {
  const isStateAdmin =
    administratorRole === "STATE_ADMIN";

  const authorizationScope =
    `${administratorRole}:${assignedStateId ?? "national"}`;

  const [filters, setFilters] =
    useState<DashboardAnalyticsFilters>({
      editionId: null,

      stateId: isStateAdmin
        ? assignedStateId
        : null,
    });

  const optionsQuery =
    useDashboardFilterOptions(
      administratorId,
      authorizationScope
    );

  if (optionsQuery.isPending) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="grid gap-4 py-6 md:grid-cols-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>

        <DashboardAnalyticsSkeleton
          cardCount={isStateAdmin ? 7 : 8}
        />
      </div>
    );
  }

  if (
    optionsQuery.isError ||
    !optionsQuery.data
  ) {
    return (
      <Card>
        <CardContent
          role="alert"
          className="flex flex-col items-center gap-4 py-10 text-center"
        >
          <AlertCircle
            className="size-8 text-destructive"
            aria-hidden="true"
          />

          <div className="space-y-1">
            <p className="font-semibold">
              Dashboard filters unavailable
            </p>

            <p className="text-sm text-muted-foreground">
              Authorized dashboard options
              could not be retrieved.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={optionsQuery.isFetching}
            onClick={() => {
              void optionsQuery.refetch();
            }}
          >
            <RefreshCw
              className="size-4"
              aria-hidden="true"
            />

            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const options = optionsQuery.data;

  const validScope = isStateAdmin
    ? Boolean(assignedStateId) &&
    !options.canSelectState &&
    options.assignedStateId ===
    assignedStateId
    : options.canSelectState &&
    options.assignedStateId === null;

  if (!validScope) {
    return (
      <Card>
        <CardContent
          role="alert"
          className="space-y-2 py-6"
        >
          <p className="font-semibold text-destructive">
            Dashboard authorization changed
          </p>

          <p className="text-sm text-muted-foreground">
            Refresh the page or sign in again
            to retrieve your current administrator
            permissions.
          </p>
        </CardContent>
      </Card>
    );
  }

  const effectiveFilters =
    normalizeDashboardFilters(
      filters,
      options
    );

  const selectedEdition =
    getSelectedDashboardEdition(
      effectiveFilters,
      options
    );

  return (
    <div className="space-y-6">
      <DashboardAnalyticsFiltersPanel
        options={options}
        filters={effectiveFilters}
        onChange={(nextFilters) => {
          setFilters(
            normalizeDashboardFilters(
              nextFilters,
              options
            )
          );
        }}
      />

      {!selectedEdition ? (
        <Card>
          <CardContent className="flex items-start gap-3 py-6">
            <CalendarDays
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />

            <div className="space-y-1">
              <p className="font-medium">
                No championship selected
              </p>

              <p className="text-sm text-muted-foreground">
                Select an available championship
                edition to view its statistics.
                If no editions exist, contact
                the platform administrator.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div
          key={[
            administratorId,
            authorizationScope,
            selectedEdition.id,
            effectiveFilters.stateId ?? "national",
          ].join(":")}

          className="space-y-6"
        >
          <LiveDashboardAnalytics
            administratorId={administratorId}

            administratorRole={administratorRole}

            assignedStateId={assignedStateId}

            filters={{
              editionId: selectedEdition.id,

              stateId: effectiveFilters.stateId,
            }}
          />

          <LiveDashboardOperations
            administratorId={administratorId}

            editionId={selectedEdition.id}

            stateId={effectiveFilters.stateId}
          />

          <LiveRegistrationTrends
            administratorId={administratorId}

            editionId={selectedEdition.id}

            stateId={effectiveFilters.stateId}
          />

          <LiveDashboardCompliance
            administratorId={administratorId}

            editionId={selectedEdition.id}

            stateId={effectiveFilters.stateId}
          />

          <LiveDashboardParticipation
            administratorId={administratorId}

            editionId={selectedEdition.id}

            stateId={effectiveFilters.stateId}
          />
        </div>
      )}
    </div>
  );
}