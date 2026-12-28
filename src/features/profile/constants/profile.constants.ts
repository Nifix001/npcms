export const PROFILE_LIMITS = {
  MIN_FULL_NAME_LENGTH: 2,
  MAX_FULL_NAME_LENGTH: 150,
  MIN_PASSWORD_LENGTH: 12,
  MAX_PASSWORD_LENGTH: 72,
  MAX_HISTORY_RECORDS: 50,
} as const;

export const PROFILE_MESSAGES = {
  UPDATED:
    "Your profile has been updated successfully.",

  UNCHANGED:
    "No profile changes were detected.",

  PASSWORD_CHANGED:
    "Your password has been changed successfully.",

  INVALID_CURRENT_PASSWORD:
    "Unable to verify your current password.",

  PASSWORD_CHANGE_FAILED:
    "Unable to change your password. Please try again.",

  PROFILE_CONFLICT:
    "Your profile has changed. Refresh the page and try again.",

  INVALID_RESPONSE:
    "The profile service returned an unexpected response.",

  RECOVERY_REQUESTED:
    "If an eligible account exists, password recovery instructions will be sent to its email address.",
} as const;

export const PROFILE_ROUTES = {
  PROFILE: "/profile",
  LOGIN: "/login",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
} as const;