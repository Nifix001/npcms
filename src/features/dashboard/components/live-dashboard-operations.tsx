"use client";

import {
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  Skeleton,
} from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import {
  useDashboardAnalytics,
} from "../hooks/use-dashboard-analytics";

import {
  useDashboardOperations,
} from "../hooks/use-dashboard-operations";

import {
  getDashboardOperationalAlerts,
  formatActivityTimestamp,
} from "../utils/dashboard-operations.utils";

import {
  DashboardOperationalAlerts,
} from "./dashboard-operational-alerts";

import {
  DashboardActivityFeed,
} from "./dashboard-activity-feed";

interface LiveDashboardOperationsProps {
  administratorId: string;

  editionId: string;

  stateId: string | null;
}

export function LiveDashboardOperations({
  administratorId,

  editionId,

  stateId,
}: LiveDashboardOperationsProps) {
  const filters = {
    editionId,

    stateId,
  };

  const operationsQuery =
    useDashboardOperations(
      administratorId,

      filters
    );

  const analyticsQuery =
    useDashboardAnalytics(
      administratorId,

      filters
    );

  const operations =
    operationsQuery.data;

  const validOperations =
    operations !== undefined &&

    operations.editionId === editionId &&

    operations.stateId === stateId;

  const analytics =
    analyticsQuery.isError ||
    analyticsQuery.isPending
      ? undefined
      : analyticsQuery.data;

  const validAnalytics =
    analytics !== undefined &&

    analytics.edition.id === editionId &&

    analytics.scope.stateId === stateId;

  const isRefreshing =
    operationsQuery.isFetching ||

    analyticsQuery.isFetching;

  const alerts =
    operations && validOperations
      ? getDashboardOperationalAlerts(
          validAnalytics
            ? analytics
            : undefined,

          operations
        )
      : [];

  function refreshOperations() {
    void Promise.all([
      operationsQuery.refetch(),

      analyticsQuery.refetch(),
    ]);
  }

  return (
    <section
      aria-label="Dashboard operational activity"

      className="space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">
            Operational monitoring
          </h2>

          <p className="text-sm text-muted-foreground">
            Monitor outstanding requirements,
            registration deadlines and recent
            administrative operations.
          </p>
        </div>

        <Button
          type="button"

          variant="outline"

          size="sm"

          disabled={isRefreshing}

          onClick={refreshOperations}
        >
          <RefreshCw
            className={cn(
              "size-4",

              isRefreshing &&
                "animate-spin"
            )}

            aria-hidden="true"
          />

          Refresh operations
        </Button>
      </div>

      {operationsQuery.isPending ? (
        <div
          role="status"

          aria-label="Loading operational activity"

          className="grid gap-4 xl:grid-cols-2"
        >
          {Array.from(
            { length: 2 },
            (_, index) => (
              <Card key={index}>
                <CardContent className="space-y-4 py-6">
                  <Skeleton className="h-5 w-48" />

                  <Skeleton className="h-16 w-full" />

                  <Skeleton className="h-16 w-full" />

                  <Skeleton className="h-16 w-full" />

                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            )
          )}
        </div>
      ) : operationsQuery.isError ||
        !operations ||
        !validOperations ? (
        <Card>
          <CardContent
            role="alert"

            className="flex flex-col items-center gap-3 py-12 text-center"
          >
            <AlertCircle
              className="size-8 text-destructive"

              aria-hidden="true"
            />

            <p className="font-medium">
              Operational monitoring unavailable
            </p>

            <p className="text-sm text-muted-foreground">
              The latest operational information
              could not be retrieved.
            </p>

            <Button
              type="button"

              variant="outline"

              disabled={isRefreshing}

              onClick={refreshOperations}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <DashboardOperationalAlerts
              alerts={alerts}

              participantAnalyticsAvailable={
                validAnalytics
              }
            />

            <DashboardActivityFeed
              key={`${editionId}:${stateId ?? "national"}`}

              activities={
                operations.activities
              }

              generatedAt={
                operations.generatedAt
              }

              activityWindowDays={
                operations.activityWindowDays
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <p>
              Operational activity refreshes
              automatically every 60 seconds
              while the dashboard is active.
            </p>

            <p>
              Updated{" "}

              {formatActivityTimestamp(
                operations.generatedAt
              )}{" "}

              WAT
            </p>
          </div>
        </>
      )}
    </section>
  );
}