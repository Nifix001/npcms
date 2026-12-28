import type {
  AdminRole,
} from "@/types/auth.types";

export const ADMINISTRATOR_ROLES = [
  "SUPER_ADMIN",
  "NATIONAL_ADMIN",
  "STATE_ADMIN",
] as const;

export const ASSIGNABLE_ADMINISTRATOR_ROLES = [
  "NATIONAL_ADMIN",
  "STATE_ADMIN",
] as const;

export const ADMINISTRATOR_ROLE_LABELS: Record<
  AdminRole,
  string
> = {
  SUPER_ADMIN: "Super Administrator",

  NATIONAL_ADMIN: "National Administrator",

  STATE_ADMIN: "State Administrator",
};

export const ADMINISTRATOR_ROLE_DESCRIPTIONS: Record<
  AdminRole,
  string
> = {
  SUPER_ADMIN:
    "Platform-level administration and national administrator management.",

  NATIONAL_ADMIN:
    "National operations and state administrator management.",

  STATE_ADMIN:
    "Administration and participant verification within an assigned state.",
};

export const ADMINISTRATOR_ACCOUNT_STATUSES = [
  "ACTIVE",
  "INACTIVE",
] as const;

export const ADMINISTRATOR_MANAGEMENT_LIMITS = {
  MIN_FULL_NAME_LENGTH: 2,

  MAX_FULL_NAME_LENGTH: 150,

  MAX_EMAIL_LENGTH: 254,

  MAX_REASON_LENGTH: 500,

  MAX_SEARCH_LENGTH: 100,

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 100,

  MAX_PAGE: 10000,
} as const;

export const ADMINISTRATOR_MANAGEMENT_MESSAGES = {
  ACCESS_DENIED:
    "You are not authorized to perform this administrator management operation.",

  SELF_MANAGEMENT_DENIED:
    "You cannot modify your own administrative membership.",

  SUPER_ADMIN_PROTECTED:
    "Super administrator memberships cannot be modified through the dashboard.",

  STATE_REQUIRED:
    "A state administrator must be assigned to a state.",

  STATE_NOT_ALLOWED:
    "National administrators cannot be assigned to an individual state.",

  INVALID_STATE:
    "The selected state is unavailable.",

  ACCOUNT_NOT_FOUND:
    "Administrator account unavailable.",

  LOAD_ACCESS_FAILED:
    "Unable to determine administrator management permissions.",
} as const;