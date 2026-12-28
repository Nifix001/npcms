export const ADMINISTRATOR_DIRECTORY_ROLES = [
  "ALL",
  "SUPER_ADMIN",
  "NATIONAL_ADMIN",
  "STATE_ADMIN",
] as const;

export const ADMINISTRATOR_DIRECTORY_STATUSES = [
  "ALL",
  "ACTIVE",
  "INACTIVE",
  "INVITED",
] as const;

export const ADMINISTRATOR_DIRECTORY_PAGE_SIZES = [
  10,
  20,
  50,
  100,
] as const;

export const ADMINISTRATOR_DIRECTORY_LIMITS = {
  MAX_SEARCH_LENGTH: 100,

  DEFAULT_PAGE: 1,

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE: 10000,
} as const;

export const ADMINISTRATOR_DIRECTORY_STATUS_LABELS = {
  ACTIVE: "Active",

  INACTIVE: "Inactive",

  INVITED: "Invited",
} as const;

export const ADMINISTRATOR_DIRECTORY_INVITATION_LABELS = {
  PENDING: "Pending",

  SENT: "Invitation sent",

  ACCEPTED: "Accepted",

  FAILED: "Failed",

  EXPIRED: "Expired",

  CANCELLED: "Cancelled",
} as const;

export const ADMINISTRATOR_DIRECTORY_STATUS_STYLES = {
  ACTIVE:
    "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400",

  INACTIVE:
    "border-border bg-muted text-muted-foreground",

  INVITED:
    "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
} as const;

export const ADMINISTRATOR_DIRECTORY_DEFAULT_FILTERS = {
  search: "",

  role: "ALL",

  state: "ALL",

  status: "ALL",

  page: 1,

  pageSize: 20,
} as const;