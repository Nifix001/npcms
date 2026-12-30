import type {
  DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

export const DEFAULT_DASHBOARD_ANALYTICS_FILTERS:
  DashboardAnalyticsFilters = {
    editionId: null,

    stateId: null,
  };

export const DASHBOARD_ANALYTICS_QUERY_KEY =
  "dashboard-analytics";

export const DASHBOARD_ANALYTICS_STALE_TIME =
  30_000;

export const DASHBOARD_ANALYTICS_GC_TIME =
  60_000;

export const DASHBOARD_ANALYTICS_REFRESH_INTERVAL =
  60_000;

export const DASHBOARD_EDITION_STATUS_LABELS = {
  DRAFT: "Draft",

  REGISTRATION_OPEN: "Registration open",

  REGISTRATION_CLOSED: "Registration closed",

  COMPLETED: "Completed",

  ARCHIVED: "Archived",
} as const;