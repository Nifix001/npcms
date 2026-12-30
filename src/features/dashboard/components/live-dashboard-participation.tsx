"use client";

import {
    useState,
} from "react";

import {
    AlertCircle,
    Building2,
    MapPinned,
    RefreshCw,
    Search,
    Trophy,
    Users,
} from "lucide-react";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Button,
} from "@/components/ui/button";

import {
    Input,
} from "@/components/ui/input";

import {
    Skeleton,
} from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import {
    useDashboardParticipation,
} from "../hooks/use-dashboard-participation";

import {
    filterParticipationByName,
    formatParticipationCount,
    formatParticipationRate,
    sortParticipation,
} from "../utils/dashboard-participation.utils";

import type {
    DashboardParticipation,
    ParticipationSort,
} from "../types/dashboard-participation.types";

import {
    ParticipationRankingChart,
} from "./participation-ranking-chart";

interface LiveDashboardParticipationProps {
    administratorId: string;

    editionId: string;

    stateId: string | null;
}

type BreakdownTab =
    | "STATES"
    | "SCHOOLS"
    | "SPORTS";

interface ParticipationTableRow {
    id: string;
    name: string;
    participants: number;
    verified: number;
    detail: string;
    secondaryCount: number | null;
    status: string | null;
}

const PAGE_SIZE = 10;

const SORT_OPTIONS: {
    value: ParticipationSort;
    label: string;
}[] = [
        {
            value: "PARTICIPANTS",
            label: "Most participants",
        },
        {
            value: "VERIFIED",
            label: "Most verified",
        },
        {
            value: "VERIFICATION_RATE",
            label: "Highest verification rate",
        },
        {
            value: "NAME",
            label: "Name (A-Z)",
        },
    ];

function ParticipationLoading() {
    return (
        <div
            role="status"
            aria-label="Loading participation analytics"
            className="space-y-4"
        >
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from(
                    { length: 4 },
                    (_, index) => (
                        <Card key={index}>
                            <CardContent className="space-y-3 py-6">
                                <Skeleton className="h-4 w-32" />

                                <Skeleton className="h-8 w-20" />

                                <Skeleton className="h-3 w-full" />
                            </CardContent>
                        </Card>
                    )
                )}
            </div>

            <Skeleton className="h-96 w-full" />
        </div>
    );
}

function ParticipationSummaryCards({
    data,
}: {
    data: DashboardParticipation;
}) {
    const summary = data.summary;

    const items = [
        {
            label: "Participating states",

            value: `${summary.participatingStates} / ${summary.totalStates}`,

            description:
                `${summary.statesWithoutParticipants} without registrations`,

            icon: MapPinned,
        },
        {
            label: "Participating schools",

            value: formatParticipationCount(
                summary.participatingSchools
            ),

            description:
                `${formatParticipationCount(summary.activeSchools)} active schools in scope`,

            icon: Building2,
        },
        {
            label: "Sports represented",

            value: formatParticipationCount(
                summary.sportsRepresented
            ),

            description:
                `${formatParticipationCount(summary.sportEntries)} sport and event entries`,

            icon: Trophy,
        },
        {
            label: "Participants with sports",

            value: formatParticipationCount(
                summary.participantsWithSports
            ),

            description:
                `${formatParticipationRate(
                    summary.participantsWithSports,
                    summary.totalParticipants
                )} of registered participants`,

            icon: Users,
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {items.map((item) => {
                const Icon = item.icon;

                return (
                    <Card key={item.label}>
                        <CardContent className="space-y-3 py-5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-medium text-muted-foreground">
                                    {item.label}
                                </p>

                                <Icon
                                    className="size-4 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </div>

                            <p className="text-2xl font-semibold tabular-nums">
                                {item.value}
                            </p>

                            <p className="text-xs text-muted-foreground">
                                {item.description}
                            </p>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}

function ParticipationTable({
    data,
}: {
    data: DashboardParticipation;
}) {
    const [tab, setTab] =
        useState<BreakdownTab>(
            data.stateId === null
                ? "STATES"
                : "SCHOOLS"
        );

    const [search, setSearch] = useState("");

    const [sort, setSort] =
        useState<ParticipationSort>(
            "PARTICIPANTS"
        );

    const [page, setPage] = useState(1);

    const tabs: {
        value: BreakdownTab;
        label: string;
    }[] = [
            {
                value: "STATES",
                label: "States",
            },
            {
                value: "SCHOOLS",
                label: "Schools",
            },
            {
                value: "SPORTS",
                label: "Sports",
            },
        ];

    const source: ParticipationTableRow[] =
        tab === "STATES"
            ? data.states.map((state) => ({
                id: state.id,

                name: state.name,

                participants: state.participants,

                verified: state.verified,

                detail: state.code,

                secondaryCount:
                    state.participatingSchools,

                status: state.isActive
                    ? "Active"
                    : "Inactive",
            }))
            : tab === "SCHOOLS"
                ? data.schools.map((school) => ({
                    id: school.id,

                    name: school.name,

                    participants: school.participants,

                    verified: school.verified,

                    detail:
                        `${school.code} · ${school.stateName}`,

                    secondaryCount: null,

                    status: school.isArchived
                        ? "Archived"
                        : "Active",
                }))
                : data.sports.map((sport) => ({
                    id: sport.id,

                    name: sport.name,

                    participants: sport.participants,

                    verified: sport.verified,

                    detail: "Sport",

                    secondaryCount: sport.entries,

                    status: null,
                }));
    const filtered = sortParticipation(
        filterParticipationByName(
            source,
            search
        ),
        sort
    );

    const totalPages = Math.max(
        1,

        Math.ceil(
            filtered.length / PAGE_SIZE
        )
    );

    const currentPage = Math.min(
        page,
        totalPages
    );

    const offset =
        (currentPage - 1) * PAGE_SIZE;

    const rows = filtered.slice(
        offset,
        offset + PAGE_SIZE
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    Detailed participation breakdown
                </CardTitle>

                <CardDescription>
                    Compare registrations and verification
                    performance within the selected scope.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
                <div
                    role="group"
                    aria-label="Participation category"
                    className="flex flex-wrap gap-2"
                >
                    {tabs.map((item) => (
                        <Button
                            key={item.value}

                            type="button"

                            variant={
                                tab === item.value
                                    ? "default"
                                    : "outline"
                            }

                            size="sm"

                            aria-pressed={
                                tab === item.value
                            }

                            onClick={() => {
                                setTab(item.value);

                                setSearch("");

                                setPage(1);
                            }}
                        >
                            {item.label}
                        </Button>
                    ))}
                </div>

                {tab === "SCHOOLS" && (
                    <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                        Showing the top{" "}
                        {data.schools.length} participating
                        schools by registration volume out of{" "}
                        {formatParticipationCount(
                            data.summary.participatingSchools
                        )}{" "}
                        participating schools. Search and sorting
                        apply to these returned schools only.
                    </p>
                )}

                {tab === "SPORTS" && (
                    <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                        Participants can register for multiple
                        sports and events. Sport participant
                        counts may overlap, while entries count
                        individual registration records.
                    </p>
                )}

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search
                            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />

                        <Input
                            aria-label="Search participation records"

                            placeholder={`Search ${tab.toLowerCase()}...`}

                            value={search}

                            className="pl-9"

                            onChange={(event) => {
                                setSearch(event.target.value);

                                setPage(1);
                            }}
                        />
                    </div>

                    <select
                        aria-label="Sort participation records"

                        value={sort}

                        className="h-9 rounded-md border bg-background px-3 text-sm"

                        onChange={(event) => {
                            const selected =
                                SORT_OPTIONS.find(
                                    (option) =>
                                        option.value ===
                                        event.target.value
                                );

                            if (selected) {
                                setSort(selected.value);

                                setPage(1);
                            }
                        }}
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-162.5 text-sm">
                        <thead className="border-b bg-muted/40">
                            <tr>
                                <th
                                    scope="col"
                                    className="px-4 py-3 text-left font-medium"
                                >
                                    #
                                </th>

                                <th
                                    scope="col"
                                    className="px-4 py-3 text-left font-medium"
                                >
                                    {tab === "STATES"
                                        ? "State"
                                        : tab === "SCHOOLS"
                                            ? "School"
                                            : "Sport"}
                                </th>

                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right font-medium"
                                >
                                    Participants
                                </th>

                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right font-medium"
                                >
                                    Verified
                                </th>

                                <th
                                    scope="col"
                                    className="px-4 py-3 text-right font-medium"
                                >
                                    Verification rate
                                </th>

                                {tab !== "SCHOOLS" && (
                                    <th
                                        scope="col"
                                        className="px-4 py-3 text-right font-medium"
                                    >
                                        {tab === "STATES"
                                            ? "Schools"
                                            : "Entries"}
                                    </th>
                                )}
                            </tr>
                        </thead>

                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={
                                            tab === "SCHOOLS"
                                                ? 5
                                                : 6
                                        }

                                        className="px-4 py-12 text-center text-muted-foreground"
                                    >
                                        No matching participation records.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((record, index) => (
                                    <tr
                                        key={record.id}
                                        className="border-b last:border-b-0 hover:bg-muted/20"
                                    >
                                        <td className="px-4 py-3 text-muted-foreground tabular-nums">
                                            {offset + index + 1}
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="space-y-1">
                                                <p className="font-medium">
                                                    {record.name}
                                                </p>

                                                <p className="text-xs text-muted-foreground">
                                                    {record.detail}
                                                </p>

                                                {record.status &&
                                                    record.status !== "Active" && (
                                                        <span className="inline-flex rounded-md border px-2 py-0.5 text-xs text-muted-foreground">
                                                            {record.status}
                                                        </span>
                                                    )}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                                            {formatParticipationCount(
                                                record.participants
                                            )}
                                        </td>

                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {formatParticipationCount(
                                                record.verified
                                            )}
                                        </td>

                                        <td className="px-4 py-3 text-right tabular-nums">
                                            {formatParticipationRate(
                                                record.verified,

                                                record.participants
                                            )}
                                        </td>

                                        {tab !== "SCHOOLS" && (
                                            <td className="px-4 py-3 text-right tabular-nums">
                                                {formatParticipationCount(
                                                    record.secondaryCount ?? 0
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                        Showing{" "}
                        {filtered.length === 0
                            ? 0
                            : offset + 1}
                        {"–"}
                        {Math.min(
                            offset + PAGE_SIZE,
                            filtered.length
                        )}{" "}
                        of {filtered.length} records
                    </p>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"

                            variant="outline"

                            size="sm"

                            disabled={currentPage <= 1}

                            onClick={() => {
                                setPage(currentPage - 1);
                            }}
                        >
                            Previous
                        </Button>

                        <span className="text-xs tabular-nums">
                            {currentPage} / {totalPages}
                        </span>

                        <Button
                            type="button"

                            variant="outline"

                            size="sm"

                            disabled={
                                currentPage >= totalPages
                            }

                            onClick={() => {
                                setPage(currentPage + 1);
                            }}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export function LiveDashboardParticipation({
    administratorId,

    editionId,

    stateId,
}: LiveDashboardParticipationProps) {
    const query = useDashboardParticipation(
        administratorId,
        {
            editionId,

            stateId,
        }
    );

    const data = query.data;

    const validResponse =
        data !== undefined &&

        data.editionId === editionId &&

        data.stateId === stateId;

    return (
        <section
            aria-label="Participation analytics"
            className="space-y-5"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <h2 className="text-xl font-semibold tracking-tight">
                        Participation breakdown
                    </h2>

                    <p className="text-sm text-muted-foreground">
                        Compare state, school and sport
                        participation across the championship.
                    </p>
                </div>

                <Button
                    type="button"

                    variant="outline"

                    size="sm"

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

                    Refresh participation
                </Button>
            </div>

            {query.isPending ? (
                <ParticipationLoading />
            ) : query.isError ||
                !data ||
                !validResponse ? (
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
                            Participation analytics unavailable
                        </p>

                        <p className="text-sm text-muted-foreground">
                            The latest participation statistics
                            could not be retrieved.
                        </p>

                        <Button
                            type="button"

                            variant="outline"

                            disabled={query.isFetching}

                            onClick={() => {
                                void query.refetch();
                            }}
                        >
                            Try again
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <ParticipationSummaryCards
                        data={data}
                    />

                    <div className="grid gap-4 xl:grid-cols-2">
                        {data.stateId === null && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>
                                        Leading states
                                    </CardTitle>

                                    <CardDescription>
                                        Top 10 states by participant
                                        registration volume.
                                    </CardDescription>
                                </CardHeader>

                                <CardContent>
                                    <ParticipationRankingChart
                                        records={data.states}

                                        limit={10}
                                    />
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    Leading schools
                                </CardTitle>

                                <CardDescription>
                                    Top 10 schools by registered
                                    participant count.
                                </CardDescription>
                            </CardHeader>

                            <CardContent>
                                <ParticipationRankingChart
                                    records={data.schools}

                                    limit={10}
                                />
                            </CardContent>
                        </Card>

                        <Card
                            className={
                                data.stateId === null
                                    ? "xl:col-span-2"
                                    : undefined
                            }
                        >
                            <CardHeader>
                                <CardTitle>
                                    Sport participation
                                </CardTitle>

                                <CardDescription>
                                    Top 10 sports by unique participants
                                    within each sport. Participants may
                                    appear in multiple sports.
                                </CardDescription>
                            </CardHeader>

                            <CardContent>
                                <ParticipationRankingChart
                                    records={data.sports}

                                    limit={10}
                                />
                            </CardContent>
                        </Card>
                    </div>

                    <ParticipationTable
                        key={`${editionId}:${stateId ?? "national"}`}

                        data={data}
                    />

                    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                        <p>
                            Based on{" "}
                            {formatParticipationCount(
                                data.summary.totalParticipants
                            )}{" "}
                            non-archived participants.
                        </p>

                        <p>
                            Updated{" "}
                            {new Intl.DateTimeFormat(
                                "en-NG",
                                {
                                    dateStyle: "medium",

                                    timeStyle: "short",

                                    timeZone: "Africa/Lagos",
                                }
                            ).format(
                                new Date(data.generatedAt)
                            )}{" "}
                            WAT
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}