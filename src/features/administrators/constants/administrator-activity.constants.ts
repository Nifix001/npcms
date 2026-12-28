export const ADMINISTRATOR_ACTIVITY_TYPES = [
  "INVITATION_CREATED",
  "INVITATION_STATUS_CHANGED",
  "ACCOUNT_CREATED",
  "ROLE_CHANGED",
  "STATE_REASSIGNED",
  "ACCOUNT_ACTIVATED",
  "ACCOUNT_DEACTIVATED",
  "PROFILE_UPDATED",
] as const;

export type AdministratorActivityType =
  (typeof ADMINISTRATOR_ACTIVITY_TYPES)[number];

export const ADMINISTRATOR_ACTIVITY_LABELS:
  Record<AdministratorActivityType, string> = {

    INVITATION_CREATED:
      "Invitation created",

    INVITATION_STATUS_CHANGED:
      "Invitation status changed",

    ACCOUNT_CREATED:
      "Administrator account created",

    ROLE_CHANGED:
      "Administrator role changed",

    STATE_REASSIGNED:
      "State reassigned",

    ACCOUNT_ACTIVATED:
      "Account activated",

    ACCOUNT_DEACTIVATED:
      "Account deactivated",

    PROFILE_UPDATED:
      "Profile updated",
  };

export const ADMINISTRATOR_ACTIVITY_LIMITS = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MAX_PAGE: 10000,
  MAX_SEARCH_LENGTH: 100,
} as const;

export const ADMINISTRATOR_ACTIVITY_MESSAGES = {
  LOAD_FAILED:
    "Unable to load administrator activity.",

  INVALID_RESPONSE:
    "The activity service returned an unexpected response.",

  EMPTY:
    "No administrator activity matches your filters.",
} as const;

export const ADMINISTRATOR_ACTIVITY_ROUTE =
  "/administrators/activity";