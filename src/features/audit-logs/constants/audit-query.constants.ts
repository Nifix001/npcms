export const AUDIT_QUERY_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE: 10000,
  MAX_PAGE_SIZE: 100,
  MAX_SEARCH_LENGTH: 100,
} as const;

export const AUDIT_PAGE_SIZES = [
  10,
  20,
  50,
  100,
] as const;

export const AUDIT_QUERY_OUTCOMES = [
  "SUCCESS",
  "FAILURE",
  "DENIED",
  "UNSPECIFIED",
] as const;

export const AUDIT_QUERY_SOURCES = [
  "CENTRALIZED",
  "ADMINISTRATOR_ACTIVITY",
  "SUPABASE_AUTH",
] as const;

export const AUDIT_QUERY_SOURCE_LABELS = {
  CENTRALIZED: "Platform audit",
  ADMINISTRATOR_ACTIVITY: "Administrator history",
  SUPABASE_AUTH: "Authentication provider",
} as const;

export const AUDIT_QUERY_OUTCOME_LABELS = {
  SUCCESS: "Successful",
  FAILURE: "Failed",
  DENIED: "Access denied",
  UNSPECIFIED: "Not specified",
} as const;

export const AUDIT_QUERY_ROUTE = "/audit-logs";

export const AUDIT_DISPLAY_TIMEZONE = "Africa/Lagos";