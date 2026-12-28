"use client";

import {
  useRef,
  useState,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  Input,
} from "@/components/ui/input";

import {
  Label,
} from "@/components/ui/label";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import {
  getAdministratorActivityAction,
} from "../actions/administrator-activity.actions";

import {
  ADMINISTRATOR_ACTIVITY_TYPES,
  ADMINISTRATOR_ACTIVITY_LABELS,
  ADMINISTRATOR_ACTIVITY_LIMITS,
} from "../constants/administrator-activity.constants";

import type {
  AdministratorActivityFilters,
  AdministratorActivityResult,
} from "../types/administrator-activity.types";

import {
  AdministratorActivitySummary,
} from "./administrator-activity-summary";

import {
  AdministratorActivityTable,
} from "./administrator-activity-table";


interface Props {
  initialData:
    AdministratorActivityResult;

  scopeLabel: string;
}


const defaultFilters:
  AdministratorActivityFilters = {

    search: "",

    activityType: "ALL",

    page: 1,

    pageSize:
      ADMINISTRATOR_ACTIVITY_LIMITS
        .DEFAULT_PAGE_SIZE,

  };


export function AdministratorActivityDashboard({
  initialData,
  scopeLabel,
}: Props) {

  const [data, setData] =
    useState(initialData);

  const [filters, setFilters] =
    useState<AdministratorActivityFilters>(
      defaultFilters
    );

  const [search, setSearch] =
    useState("");

  const [activityType, setActivityType] =
    useState<
      AdministratorActivityFilters["activityType"]
    >("ALL");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const busyRef =
    useRef(false);


  const totalPages =
    Math.max(

      1,

      Math.min(

        ADMINISTRATOR_ACTIVITY_LIMITS.MAX_PAGE,

        Math.ceil(
          data.total / data.pageSize
        )

      )

    );


  const firstRecord =
    data.records.length === 0

      ? 0

      : (data.page - 1) *
          data.pageSize + 1;


  const lastRecord =
    data.records.length === 0

      ? 0

      : firstRecord +
          data.records.length - 1;


  async function loadActivity(
    nextFilters:
      AdministratorActivityFilters
  ) {

    if (busyRef.current) {

      return;

    }

    busyRef.current = true;

    setLoading(true);

    setError(null);

    try {

      const result =
        await getAdministratorActivityAction(
          nextFilters
        );

      if (!result.success) {

        setError(result.error);

        toast.error(result.error);

        return;

      }

      setData(result.data);

      setFilters(nextFilters);

    } catch {

      setError(
        "Unable to retrieve activity records. Please try again."
      );

    } finally {

      busyRef.current = false;

      setLoading(false);

    }
  }


  function handleSearch(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    void loadActivity({

      ...filters,

      search: search.trim(),

      activityType,

      page: 1,

    });

  }


  function handleReset() {

    setSearch("");

    setActivityType("ALL");

    void loadActivity({

      ...defaultFilters,

    });

  }


  return (

    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-4">

        <div className="flex items-center gap-3">

          <ShieldCheck className="size-5 shrink-0 text-primary" />

          <div>

            <p className="text-sm font-medium">

              {scopeLabel}

            </p>

            <p className="text-xs text-muted-foreground">

              Activity records are restricted
              according to your administrator role.

            </p>

          </div>

        </div>

        <Button

          variant="outline"

          disabled={loading}

          onClick={() => {

            void loadActivity(filters);

          }}

        >

          <RefreshCw
            className={`mr-2 size-4 ${
              loading ? "animate-spin" : ""
            }`}
          />

          Refresh

        </Button>

      </div>


      <AdministratorActivitySummary
        summary={data.summary}
      />


      <Card>

        <CardHeader>

          <CardTitle>

            Activity history

          </CardTitle>

          <CardDescription>

            Search and review recorded administrator events.

          </CardDescription>

        </CardHeader>


        <CardContent className="space-y-5">

          <form

            onSubmit={handleSearch}

            className="flex flex-wrap items-end gap-3"

          >

            <div className="min-w-55 flex-1 space-y-2">

              <Label htmlFor="activity-search">

                Search

              </Label>

              <div className="relative">

                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input

                  id="activity-search"

                  className="pl-9"

                  placeholder="Search administrator names..."

                  value={search}

                  maxLength={
                    ADMINISTRATOR_ACTIVITY_LIMITS
                      .MAX_SEARCH_LENGTH
                  }

                  disabled={loading}

                  onChange={(event) => {

                    setSearch(event.target.value);

                  }}

                />

              </div>

            </div>


            <div className="min-w-50 space-y-2">

              <Label htmlFor="activity-type">

                Activity type

              </Label>

              <select

                id="activity-type"

                value={activityType}

                disabled={loading}

                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"

                onChange={(event) => {

                  setActivityType(

                    event.target.value as
                      AdministratorActivityFilters["activityType"]

                  );

                }}

              >

                <option value="ALL">

                  All activity types

                </option>

                {
                  ADMINISTRATOR_ACTIVITY_TYPES.map(
                    (type) => (

                      <option
                        key={type}
                        value={type}
                      >

                        {
                          ADMINISTRATOR_ACTIVITY_LABELS[
                            type
                          ]
                        }

                      </option>

                    )
                  )
                }

              </select>

            </div>


            <Button
              type="submit"
              disabled={loading}
            >

              {loading && (

                <Loader2 className="mr-2 size-4 animate-spin" />

              )}

              Apply filters

            </Button>


            <Button

              type="button"

              variant="outline"

              disabled={loading}

              onClick={handleReset}

            >

              Reset

            </Button>

          </form>


          {error && (

            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >

              {error}

            </div>

          )}


          <div

            aria-busy={loading}

            className={`overflow-hidden rounded-lg border ${
              loading ? "opacity-60" : ""
            }`}

          >

            <AdministratorActivityTable
              records={data.records}
            />

          </div>


          <div className="flex flex-wrap items-center justify-between gap-4">

            <p className="text-sm text-muted-foreground">

              Showing {firstRecord}–{lastRecord} of{" "}

              {
                data.total.toLocaleString()
              } records

            </p>


            <div className="flex flex-wrap items-center gap-3">

              <select

                aria-label="Records per page"

                value={data.pageSize}

                disabled={loading}

                className="h-9 rounded-md border border-input bg-background px-2 text-sm"

                onChange={(event) => {

                  void loadActivity({

                    ...filters,

                    page: 1,

                    pageSize:
                      Number(event.target.value),

                  });

                }}

              >

                <option value={10}>10 per page</option>

                <option value={20}>20 per page</option>

                <option value={50}>50 per page</option>

                <option value={100}>100 per page</option>

              </select>


              <Button

                variant="outline"

                size="icon"

                aria-label="Previous page"

                disabled={
                  loading ||
                  data.page <= 1
                }

                onClick={() => {

                  void loadActivity({

                    ...filters,

                    page: data.page - 1,

                  });

                }}

              >

                <ChevronLeft className="size-4" />

              </Button>


              <span className="text-sm">

                {data.page} / {totalPages}

              </span>


              <Button

                variant="outline"

                size="icon"

                aria-label="Next page"

                disabled={
                  loading ||
                  data.page >= totalPages
                }

                onClick={() => {

                  void loadActivity({

                    ...filters,

                    page: data.page + 1,

                  });

                }}

              >

                <ChevronRight className="size-4" />

              </Button>

            </div>

          </div>

        </CardContent>

      </Card>

    </div>

  );
}