import {
  z,
} from "zod";

import {
  ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS,
  ADMINISTRATOR_DIRECTORY_LIMITS,
  ADMINISTRATOR_DIRECTORY_ROLES,
  ADMINISTRATOR_DIRECTORY_STATUSES,
} from "../constants/administrator-directory.constants";

import {
  administratorDirectoryFiltersSchema,
  administratorDirectoryPageSizeSchema,
  administratorDirectoryStateFilterSchema,
} from "../schemas/administrator-directory.schema";

import type {
  AdministratorDirectoryFilters,
  AdministratorDirectorySearchParams,
} from "../types/administrator-directory.types";


function firstValue(
  value: string | string[] | undefined
): string | undefined {

  return Array.isArray(value)
    ? value[0]
    : value;
}


function parsePositiveInteger(
  value: string | undefined,
  fallback: number
): number {

  if (
    !value ||
    !/^\d+$/.test(value)
  ) {
    return fallback;
  }

  const parsed =
    Number(value);

  return Number.isSafeInteger(parsed) &&
    parsed > 0

    ? parsed

    : fallback;
}


export function parseAdministratorDirectorySearchParams(
  params: AdministratorDirectorySearchParams
): AdministratorDirectoryFilters {

  const defaults =
    ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS;

  const role =
    z.enum(
      ADMINISTRATOR_DIRECTORY_ROLES
    ).safeParse(
      firstValue(params.role)
    );

  const state =
    administratorDirectoryStateFilterSchema
      .safeParse(
        firstValue(params.state)
      );

  const status =
    z.enum(
      ADMINISTRATOR_DIRECTORY_STATUSES
    ).safeParse(
      firstValue(params.status)
    );

  const pageSize =
    administratorDirectoryPageSizeSchema
      .safeParse(

        parsePositiveInteger(

          firstValue(params.pageSize),

          defaults.pageSize
        )
      );

  const search = (
    firstValue(params.search) ?? ""
  )
    .trim()
    .slice(
      0,

      ADMINISTRATOR_DIRECTORY_LIMITS
        .MAX_SEARCH_LENGTH
    );

  const page =
    Math.min(

      parsePositiveInteger(
        firstValue(params.page),

        defaults.page
      ),

      ADMINISTRATOR_DIRECTORY_LIMITS
        .MAX_PAGE
    );

  return administratorDirectoryFiltersSchema
    .parse({

      search,

      role:
        role.success
          ? role.data
          : defaults.role,

      state:
        state.success
          ? state.data
          : defaults.state,

      status:
        status.success
          ? status.data
          : defaults.status,

      page,

      pageSize:
        pageSize.success
          ? pageSize.data
          : defaults.pageSize,

    });
}


export function buildAdministratorDirectoryUrl(
  filters: AdministratorDirectoryFilters,

  changes: Partial<
    AdministratorDirectoryFilters
  > = {}
): string {

  const next =
    administratorDirectoryFiltersSchema
      .parse({
        ...filters,

        ...changes,
      });

  const defaults =
    ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS;

  const params =
    new URLSearchParams();

  if (next.search) {
    params.set(
      "search",

      next.search
    );
  }

  if (next.role !== defaults.role) {
    params.set(
      "role",

      next.role
    );
  }

  if (next.state !== defaults.state) {
    params.set(
      "state",

      next.state
    );
  }

  if (next.status !== defaults.status) {
    params.set(
      "status",

      next.status
    );
  }

  if (next.page !== defaults.page) {
    params.set(
      "page",

      String(next.page)
    );
  }

  if (
    next.pageSize !== defaults.pageSize
  ) {
    params.set(
      "pageSize",

      String(next.pageSize)
    );
  }

  const query =
    params.toString();

  return query
    ? `/administrators?${query}`
    : "/administrators";
}


export function hasAdministratorDirectoryFilters(
  filters: AdministratorDirectoryFilters
): boolean {

  return Boolean(
    filters.search ||

    filters.role !== "ALL" ||

    filters.state !== "ALL" ||

    filters.status !== "ALL"
  );
}