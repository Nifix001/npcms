"use client";

import {
  useState,
  useTransition,
} from "react";

import type {
  FormEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  Search,
  Filter,
  RotateCcw,
  Loader2,
} from "lucide-react";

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
} from "@/components/ui/card";

import {
  ADMINISTRATOR_ROLE_LABELS,
} from "../constants/administrator-management.constants";

import {
  ADMINISTRATOR_DIRECTORY_LIMITS,
  ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,
  ADMINISTRATOR_DIRECTORY_PAGE_SIZES,
} from "../constants/administrator-directory.constants";

import {
  buildAdministratorDirectoryUrl,
  hasAdministratorDirectoryFilters,
} from "../utils/administrator-directory-query";

import type {
  AdministratorDirectoryFilters as Filters,
  AdministratorDirectoryState,
  AdministratorDirectoryRoleFilter,
  AdministratorDirectoryStatusFilter,
  AdministratorDirectoryPageSize,
} from "../types/administrator-directory.types";

import type {
  AdministratorManagementAccess,
} from "../types/administrator-management.types";


interface Props {

  filters: Filters;

  states: AdministratorDirectoryState[];

  access: AdministratorManagementAccess;

}


const selectClassName =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";


export function AdministratorDirectoryFilters({
  filters,
  states,
  access,
}: Props) {

  const router =
    useRouter();

  const [
    isPending,
    startTransition,
  ] = useTransition();

  const [
    draft,
    setDraft,
  ] = useState<Filters>(
    filters
  );


  function updateFilter<
    K extends keyof Filters
  >(
    key: K,

    value: Filters[K]
  ) {

    setDraft((current) => ({

      ...current,

      [key]: value,

    }));

  }


  function applyFilters(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    const url =
      buildAdministratorDirectoryUrl(

        draft,

        {
          page: 1,
        }
      );

    startTransition(() => {

      router.push(
        url,

        {
          scroll: false,
        }
      );

    });

  }


  function resetFilters() {

    const defaults: Filters = {

      ...ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,

      pageSize:
        filters.pageSize,

    };

    setDraft(defaults);

    startTransition(() => {

      router.push(

        buildAdministratorDirectoryUrl(
          defaults
        ),

        {
          scroll: false,
        }
      );

    });

  }


  const roles =
    access.canViewNationally

      ? (
          [
            "SUPER_ADMIN",
            "NATIONAL_ADMIN",
            "STATE_ADMIN",
          ] as const
        )

      : (
          [
            "STATE_ADMIN",
          ] as const
        );


  const availableRole =
    draft.role === "ALL" ||

    roles.some(
      (role) =>
        role === draft.role
    );


  const availableState =
    draft.state === "ALL" ||

    (
      draft.state === "NATIONAL" &&

      access.canViewNationally
    ) ||

    states.some(
      (state) =>
        state.id === draft.state
    );


  return (

    <Card>

      <CardContent className="space-y-5 p-5">

        <div className="flex items-center gap-2">

          <Filter className="size-4 text-muted-foreground" />

          <h2 className="font-semibold">
            Search and filters
          </h2>

        </div>

        <form
          onSubmit={applyFilters}
          className="space-y-4"
        >

          <fieldset
            disabled={isPending}
            className="space-y-4"
          >

            <div className="space-y-2">

              <Label htmlFor="administrator-search">

                Search administrators

              </Label>

              <div className="relative">

                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input

                  id="administrator-search"

                  value={draft.search}

                  maxLength={
                    ADMINISTRATOR_DIRECTORY_LIMITS
                      .MAX_SEARCH_LENGTH
                  }

                  placeholder="Search by name or email..."

                  className="pl-9"

                  onChange={(event) =>

                    updateFilter(
                      "search",

                      event.target.value
                    )

                  }

                />

              </div>

            </div>


            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <div className="space-y-2">

                <Label htmlFor="administrator-role-filter">
                  Role
                </Label>

                <select

                  id="administrator-role-filter"

                  className={selectClassName}

                  value={draft.role}

                  onChange={(event) =>

                    updateFilter(

                      "role",

                      event.target.value as
                        AdministratorDirectoryRoleFilter

                    )

                  }

                >

                  <option value="ALL">
                    All permitted roles
                  </option>

                  {!availableRole && (

                    <option
                      value={draft.role}
                      disabled
                    >

                      Unavailable role

                    </option>

                  )}

                  {roles.map((role) => (

                    <option
                      key={role}
                      value={role}
                    >

                      {
                        ADMINISTRATOR_ROLE_LABELS[
                          role
                        ]
                      }

                    </option>

                  ))}

                </select>

              </div>


              <div className="space-y-2">

                <Label htmlFor="administrator-state-filter">
                  State
                </Label>

                <select

                  id="administrator-state-filter"

                  className={selectClassName}

                  value={draft.state}

                  onChange={(event) =>

                    updateFilter(

                      "state",

                      event.target.value
                    )

                  }

                >

                  <option value="ALL">
                    All permitted states
                  </option>

                  {access.canViewNationally && (

                    <option value="NATIONAL">
                      National jurisdiction
                    </option>

                  )}

                  {!availableState && (

                    <option
                      value={draft.state}
                      disabled
                    >

                      Unavailable state

                    </option>

                  )}

                  {states.map((state) => (

                    <option
                      key={state.id}
                      value={state.id}
                    >

                      {state.name}

                      {
                        !state.isActive
                          ? " (Inactive)"
                          : ""
                      }

                    </option>

                  ))}

                </select>

              </div>


              <div className="space-y-2">

                <Label htmlFor="administrator-status-filter">
                  Account status
                </Label>

                <select

                  id="administrator-status-filter"

                  className={selectClassName}

                  value={draft.status}

                  onChange={(event) =>

                    updateFilter(

                      "status",

                      event.target.value as
                        AdministratorDirectoryStatusFilter

                    )

                  }

                >

                  <option value="ALL">
                    All statuses
                  </option>

                  <option value="ACTIVE">
                    Active
                  </option>

                  <option value="INACTIVE">
                    Inactive
                  </option>

                  <option value="INVITED">
                    Invited
                  </option>

                </select>

              </div>


              <div className="space-y-2">

                <Label htmlFor="administrator-page-size">
                  Records per page
                </Label>

                <select

                  id="administrator-page-size"

                  className={selectClassName}

                  value={draft.pageSize}

                  onChange={(event) =>

                    updateFilter(

                      "pageSize",

                      Number(
                        event.target.value
                      ) as AdministratorDirectoryPageSize

                    )

                  }

                >

                  {
                    ADMINISTRATOR_DIRECTORY_PAGE_SIZES
                      .map((size) => (

                        <option
                          key={size}
                          value={size}
                        >

                          {size} records

                        </option>

                      ))
                  }

                </select>

              </div>

            </div>

          </fieldset>


          <div className="flex flex-wrap items-center gap-2">

            <Button
              type="submit"
              disabled={isPending}
            >

              {isPending ? (

                <Loader2 className="mr-2 size-4 animate-spin" />

              ) : (

                <Search className="mr-2 size-4" />

              )}

              Apply filters

            </Button>


            <Button

              type="button"

              variant="outline"

              disabled={isPending}

              onClick={resetFilters}

            >

              <RotateCcw className="mr-2 size-4" />

              Reset filters

            </Button>


            {
              hasAdministratorDirectoryFilters(
                filters
              ) && (

                <span className="text-xs text-muted-foreground">

                  Filters are currently applied.

                </span>

              )
            }

          </div>

        </form>

      </CardContent>

    </Card>

  );

}