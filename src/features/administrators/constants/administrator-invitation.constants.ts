export const ADMINISTRATOR_INVITATION_STATUSES = [
  "PENDING",
  "SENT",
  "ACCEPTED",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
] as const;

export const ADMINISTRATOR_INVITATION_LIMITS = {
  EXPIRATION_HOURS: 24,

  MAX_INVITATIONS_PER_HOUR: 20,
} as const;

export const ADMINISTRATOR_INVITATION_ROUTES = {
  INVITE: "/administrators/invite",

  ACCEPT: "/auth/accept-invitation",

  RESET_PASSWORD: "/reset-password",

  ADMINISTRATORS: "/administrators",

  LOGIN: "/login",
} as const;

export const ADMINISTRATOR_INVITATION_MESSAGES = {
  SUCCESS:
    "Administrator invitation sent successfully.",

  PROCESSING:
    "This invitation is already being processed.",

  FAILED:
    "Unable to complete the invitation. Contact the platform administrator before retrying.",

  DUPLICATE:
    "An account or invitation already exists for this email address.",

  INVALID_URL:
    "The application invitation URL is not configured correctly.",

  INVALID_RESPONSE:
    "The invitation service returned an unexpected response.",

  ACCEPTANCE_FAILED:
    "This invitation is invalid, expired or unavailable.",
} as const;