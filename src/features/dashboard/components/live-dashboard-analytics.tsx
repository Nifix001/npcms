"use client";

import {
    AlertCircle,
    CalendarDays,
    Globe2,
    MapPin,
    RefreshCw,
    Users,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

import {
    useDashboardAnalytics,
} from "../hooks/use-dashboard-analytics";

import {
    DEFAULT_DASHBOARD_ANALYTICS_FILTERS,
    DASHBOARD_EDITION_STATUS_LABELS,
} from "../constants/dashboard-analytics.constants";

import {
    formatDashboardTimestamp,
} from "../utils/dashboard-analytics.utils";

import type {
    DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

import {
    DashboardKpiGrid,
} from "./dashboard-kpi-grid";

import {
    DashboardComplianceSummary,
} from "./dashboard-compliance-summary";

import {
    DashboardAnalyticsSkeleton,
} from "./dashboard-analytics-skeleton";

interface LiveDashboardAnalyticsProps {
    administratorId: string;

    administratorRole:
    | "SUPER_ADMIN"
    | "NATIONAL_ADMIN"
    | "STATE_ADMIN";

    assignedStateId?: string | null;

    filters?: DashboardAnalyticsFilters;
}

export function LiveDashboardAnalytics({
    administratorId,
    administratorRole,
    assignedStateId = null,
    filters =
    DEFAULT_DASHBOARD_ANALYTICS_FILTERS,
}: LiveDashboardAnalyticsProps) {
    const isStateAdmin =
        administratorRole === "STATE_ADMIN";

    const effectiveFilters = {
        editionId: filters.editionId,

        stateId: isStateAdmin
            ? assignedStateId
            : filters.stateId,
    };
    const query = useDashboardAnalytics(
        administratorId,
        effectiveFilters,
        !isStateAdmin ||
        assignedStateId !== null
    );

    if (
        isStateAdmin &&
        !assignedStateId
    ) {
        return (
            <Card>
                <CardContent className="flex items-start gap-3 py-6">
                    <AlertCircle
                        className="mt-0.5 size-5 shrink-0 text-destructive"
                        aria-hidden="true"
                    />

                    <div className="space-y-1">
                        <p className="font-medium">
                            State assignment unavailable
                        </p>

                        <p className="text-sm text-muted-foreground">
                            Contact the platform administrator
                            to confirm your state assignment.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (query.isPending) {
        return (
            <DashboardAnalyticsSkeleton
                cardCount={isStateAdmin ? 7 : 8}
            />
        );
    }

    if (
        query.isError ||
        !query.data
    ) {
        return (
            <Card>
                <CardContent
                    role="alert"
                    className="flex flex-col items-center gap-4 py-10 text-center"
                >
                    <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
                        <AlertCircle
                            className="size-6 text-destructive"
                            aria-hidden="true"
                        />
                    </div>

                    <div className="space-y-1">
                        <h2 className="font-semibold">
                            Dashboard statistics unavailable
                        </h2>

                        <p className="max-w-md text-sm text-muted-foreground">
                            The latest statistics could not
                            be retrieved. Please try again.
                        </p>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        disabled={query.isFetching}
                        onClick={() => {
                            void query.refetch();
                        }}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                query.isFetching &&
                                "animate-spin"
                            )}
                            aria-hidden="true"
                        />

                        Try again
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const analytics = query.data;

    const scopeMatches =
        isStateAdmin
            ? analytics.scope.type === "STATE" &&
            analytics.scope.stateId ===
            assignedStateId
            : analytics.scope.stateId ===
            effectiveFilters.stateId;

    const editionMatches =
        effectiveFilters.editionId === null ||
        analytics.edition.id ===
        effectiveFilters.editionId;

    if (
        !scopeMatches ||
        !editionMatches
    ) {
        return (
            <Card>
                <CardContent
                    role="alert"
                    className="space-y-2 py-6"
                >
                    <p className="font-medium text-destructive">
                        Dashboard scope mismatch
                    </p>

                    <p className="text-sm text-muted-foreground">
                        Refresh the page to retrieve statistics
                        for your authorized scope.
                    </p>
                </CardContent>
            </Card>
        );
    }

    const isNationalScope =
        analytics.scope.type === "NATIONAL";

    const ScopeIcon =
        isNationalScope
            ? Globe2
            : MapPin;

    const dashboardTitle =
        isNationalScope
            ? "National dashboard"
            : `${analytics.scope.stateName} dashboard`;

    return (
        <section
            aria-label="Live operational dashboard"
            className="space-y-6"
        >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2">
                    <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                        {dashboardTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-2">
                            <CalendarDays
                                className="size-4"
                                aria-hidden="true"
                            />

                            {analytics.edition.name}
                        </span>

                        <span className="inline-flex items-center gap-2">
                            <ScopeIcon
                                className="size-4"
                                aria-hidden="true"
                            />

                            {isNationalScope
                                ? "National overview"
                                : analytics.scope.stateName}
                        </span>
                    </div>

                    <p className="text-sm text-muted-foreground">
                        {
                            DASHBOARD_EDITION_STATUS_LABELS[
                            analytics.edition.status
                            ]
                        }
                    </p>
                </div>

                <div className="flex flex-col gap-2 lg:items-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={query.isFetching}
                        onClick={() => {
                            void query.refetch();
                        }}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                query.isFetching &&
                                "animate-spin"
                            )}
                            aria-hidden="true"
                        />

                        {query.isFetching
                            ? "Refreshing..."
                            : "Refresh statistics"}
                    </Button>

                    <p
                        className="text-xs text-muted-foreground"
                        aria-live="polite"
                    >
                        Updated{" "}
                        {formatDashboardTimestamp(
                            analytics.generatedAt
                        )}{" "}
                        WAT
                    </p>

                    <p className="text-xs text-muted-foreground">
                        Automatic refresh every 60 seconds
                        while active
                    </p>
                </div>
            </div>

            {analytics.participants.total === 0 && (
                <Card className="border-dashed">
                    <CardContent className="flex items-start gap-3 py-5">
                        <Users
                            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                        />

                        <div className="space-y-1">
                            <p className="text-sm font-medium">
                                No participants registered
                            </p>

                            <p className="text-sm text-muted-foreground">
                                Statistics will update as participants
                                are registered for this championship
                                within your selected scope.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}

            <DashboardKpiGrid
                analytics={analytics}
            />

            <DashboardComplianceSummary
                analytics={analytics}
            />
        </section>
    );
}