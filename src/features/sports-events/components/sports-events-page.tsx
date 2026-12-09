
"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Trophy,
  CalendarDays,
  Pencil,
  RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  useSportsEventsManagement,
  useSportsEventsMutations,
} from "../hooks/use-sports-events";

import {
  SportForm,
} from "./sport-form";

import {
  EventForm,
} from "./event-form";

import type {
  Database,
} from "@/types/database.types";

import type {
  SportInput,
  SportUpdateInput,
  EventInput,
  EventUpdateInput,
} from "../schemas/sports-events.schema";

type SportRow =
  Database["public"]["Tables"]["sports"]["Row"];

type EventRow =
  Database["public"]["Tables"]["championship_events"]["Row"];

type StatusFilter = "all" | "active" | "inactive";

function StatusLabel({ active }: { active: boolean }) {
  return (
    <span
      className={
        active
          ? "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
          : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
      }
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed p-10 text-center">
      <Trophy className="mx-auto size-8 text-muted-foreground" />

      <h3 className="mt-3 font-semibold">{title}</h3>

      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

const EMPTY_SPORTS: SportRow[] = [];
const EMPTY_EVENTS: EventRow[] = [];

export function SportsEventsPage() {
  const { can } = usePermissions();

  const canManageSports = can(PERMISSIONS.SPORTS_MANAGE);
  const canManageEvents = can(
    PERMISSIONS.CHAMPIONSHIP_EVENTS_MANAGE
  );

  const canManage = canManageSports || canManageEvents;

  const [activeTab, setActiveTab] = useState<
    "sports" | "events"
  >("sports");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [editionFilter, setEditionFilter] =
    useState("all");

  const [sportFilter, setSportFilter] =
    useState("all");

  const [sportDialogOpen, setSportDialogOpen] =
    useState(false);

  const [eventDialogOpen, setEventDialogOpen] =
    useState(false);

  const [selectedSport, setSelectedSport] =
    useState<SportRow | null>(null);

  const [selectedEvent, setSelectedEvent] =
    useState<EventRow | null>(null);

  const query = useSportsEventsManagement(
    editionFilter === "all" ? undefined : editionFilter
  );

  const mutations = useSportsEventsMutations();

  const sports = query.data?.sports ?? EMPTY_SPORTS;
  const events = query.data?.events ?? EMPTY_EVENTS;
  const editions = query.data?.editions ?? [];

  const sportNames = useMemo(
    () =>
      new Map(
        sports.map((sport) => [sport.id, sport.name])
      ),
    [sports]
  );

  const filteredSports = useMemo(() => {
    const term = search.trim().toLowerCase();

    return sports.filter((sport) => {
      const matchesSearch =
        !term ||
        sport.name.toLowerCase().includes(term) ||
        sport.code.toLowerCase().includes(term) ||
        (sport.description ?? "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && sport.is_active) ||
        (statusFilter === "inactive" && !sport.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [sports, search, statusFilter]);

  const filteredEvents = useMemo(() => {
    const term = search.trim().toLowerCase();

    return events.filter((event) => {
      const sportName =
        sportNames.get(event.sport_id) ?? "";

      const matchesSearch =
        !term ||
        event.name.toLowerCase().includes(term) ||
        event.event_code.toLowerCase().includes(term) ||
        (event.discipline ?? "").toLowerCase().includes(term) ||
        sportName.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && event.is_active) ||
        (statusFilter === "inactive" && !event.is_active);

      const matchesSport =
        sportFilter === "all" ||
        event.sport_id === sportFilter;

      return matchesSearch && matchesStatus && matchesSport;
    });
  }, [
    events,
    sportNames,
    search,
    statusFilter,
    sportFilter,
  ]);

  async function handleSportSubmit(
    values: SportInput | SportUpdateInput
  ) {
    try {
      if ("sportId" in values) {
        await mutations.updateSport.mutateAsync(values);
        toast.success("Sport updated successfully.");
      } else {
        await mutations.createSport.mutateAsync(values);
        toast.success("Sport created successfully.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save sport."
      );

      throw error;
    }
  }

  async function handleEventSubmit(
    values: EventInput | EventUpdateInput
  ) {
    try {
      if ("eventId" in values) {
        await mutations.updateEvent.mutateAsync(values);
        toast.success("Championship event updated.");
      } else {
        await mutations.createEvent.mutateAsync(values);
        toast.success("Championship event created.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save championship event."
      );

      throw error;
    }
  }

  function openNewSport() {
    setSelectedSport(null);
    setSportDialogOpen(true);
  }

  function openEditSport(sport: SportRow) {
    setSelectedSport(sport);
    setSportDialogOpen(true);
  }

  function openNewEvent() {
    setSelectedEvent(null);
    setEventDialogOpen(true);
  }

  function openEditEvent(event: EventRow) {
    setSelectedEvent(event);
    setEventDialogOpen(true);
  }

  const activeSports = sports.filter(
    (sport) => sport.is_active
  ).length;

  const activeEvents = events.filter(
    (event) => event.is_active
  ).length;

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Sports & Events
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage the national sports catalogue and championship events.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border bg-muted/30"
            />
          ))}
        </div>

        <div className="h-64 animate-pulse rounded-xl border bg-muted/30" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">
          Sports & Events
        </h1>

        <div className="rounded-xl border border-destructive/30 p-6">
          <p className="font-medium">
            Unable to load the sports catalogue.
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            {query.error instanceof Error
              ? query.error.message
              : "An unexpected error occurred."}
          </p>

          <Button
            className="mt-4"
            variant="outline"
            onClick={() => void query.refetch()}
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Sports & Events
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage the national sports catalogue and championship events.
          </p>

          {!canManage && (
            <p className="mt-2 text-xs text-muted-foreground">
              Read-only access. Contact a National or Super Administrator to make changes.
            </p>
          )}
        </div>

        {canManage && activeTab === "sports" && (
          <Button onClick={openNewSport}>
            <Plus className="size-4" />
            Add sport
          </Button>
        )}

        {canManage && activeTab === "events" && (
          <Button
            onClick={openNewEvent}
            disabled={
              sports.filter((sport) => sport.is_active).length === 0 ||
              editions.length === 0
            }
          >
            <Plus className="size-4" />
            Add event
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm text-muted-foreground">
                Active sports
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {activeSports}
              </p>
            </div>

            <div className="rounded-lg bg-primary/10 p-3">
              <Trophy className="size-5 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm text-muted-foreground">
                Active events{editionFilter !== "all" ? " in selected edition" : ""}
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {activeEvents}
              </p>
            </div>

            <div className="rounded-lg bg-primary/10 p-3">
              <CalendarDays className="size-5 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-3">
        <Button
          variant={activeTab === "sports" ? "default" : "ghost"}
          onClick={() => {
            setActiveTab("sports");
            setSearch("");
            setStatusFilter("all");
          }}
        >
          <Trophy className="size-4" />
          Sports catalogue
        </Button>

        <Button
          variant={activeTab === "events" ? "default" : "ghost"}
          onClick={() => {
            setActiveTab("events");
            setSearch("");
            setStatusFilter("all");
          }}
        >
          <CalendarDays className="size-4" />
          Championship events
        </Button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
            placeholder={
              activeTab === "sports"
                ? "Search sport name, code or description..."
                : "Search event, code, discipline or sport..."
            }
          />
        </div>

        {activeTab === "events" && (
          <select
            aria-label="Filter by championship edition"
            value={editionFilter}
            onChange={(event) => {
              setEditionFilter(event.target.value);
              setSportFilter("all");
            }}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All editions</option>
            {editions.map((edition) => (
              <option key={edition.id} value={edition.id}>
                {edition.name} ({edition.year})
              </option>
            ))}
          </select>
        )}

        {activeTab === "events" && (
          <select
            aria-label="Filter by sport"
            value={sportFilter}
            onChange={(event) => setSportFilter(event.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="all">All sports</option>
            {sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {activeTab === "sports" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Sports catalogue</h2>
              <p className="text-sm text-muted-foreground">
                {filteredSports.length} sport(s) found
              </p>
            </div>
          </div>

          {filteredSports.length === 0 ? (
            <EmptyState
              title="No sports found"
              description="No sports match your search or status filter."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSports.map((sport) => (
                <Card key={sport.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <CardTitle>{sport.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {sport.code}
                        </CardDescription>
                      </div>

                      <StatusLabel active={sport.is_active} />
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <p className="min-h-10 text-sm text-muted-foreground">
                      {sport.description || "No description provided."}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium">
                        {sport.sport_format.replaceAll("_", " ")}
                      </span>

                      <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium">
                        {Array.isArray(sport.registration_fields)
                          ? sport.registration_fields.length
                          : 0}{" "}
                        custom field(s)
                      </span>
                    </div>

                    {canManageSports && (
                      <div className="border-t pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={() => openEditSport(sport)}
                        >
                          <Pencil className="size-4" />
                          Edit sport
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "events" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Championship events</h2>
              <p className="text-sm text-muted-foreground">
                {filteredEvents.length} event(s) found
              </p>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <EmptyState
              title="No championship events found"
              description="Try another edition, sport, search term or status filter."
            />
          ) : (
            <div className="space-y-3">
              {filteredEvents.map((event) => (
                <Card key={event.id}>
                  <CardContent className="flex flex-col justify-between gap-4 pt-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">
                          {event.name}
                        </h3>

                        <StatusLabel active={event.is_active} />
                      </div>

                      <p className="text-sm text-muted-foreground">
                        {event.event_code} ·{" "}
                        {sportNames.get(event.sport_id) ?? "Unknown sport"}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Gender: {event.gender_category}
                        </span>

                        {event.discipline && (
                          <span>
                            Discipline: {event.discipline}
                          </span>
                        )}

                        {event.age_category && (
                          <span>
                            Age: {event.age_category}
                          </span>
                        )}

                        <span>
                          {Array.isArray(event.registration_fields)
                            ? event.registration_fields.length
                            : 0}{" "}
                          custom field(s)
                        </span>
                      </div>
                    </div>

                    {canManageEvents && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => openEditEvent(event)}
                      >
                        <Pencil className="size-4" />
                        Edit event
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      )}

      {canManageSports && sportDialogOpen && (
        <SportForm
          key={selectedSport?.id ?? "new-sport"}
          open={sportDialogOpen}
          onOpenChange={(open) => {
            setSportDialogOpen(open);
            if (!open) setSelectedSport(null);
          }}
          initialSport={selectedSport}
          pending={mutations.isPending}
          onSubmit={handleSportSubmit}
        />
      )}

      {canManageEvents && eventDialogOpen && (
        <EventForm
          key={selectedEvent?.id ?? "new-event"}
          open={eventDialogOpen}
          onOpenChange={(open) => {
            setEventDialogOpen(open);
            if (!open) setSelectedEvent(null);
          }}
          initialEvent={selectedEvent}
          sports={sports}
          editions={editions}
          pending={mutations.isPending}
          onSubmit={handleEventSubmit}
        />
      )}
    </div>
  );
}
