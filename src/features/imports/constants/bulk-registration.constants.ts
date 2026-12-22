export const BULK_REGISTRATION_LIMITS = {
  MAX_PARTICIPANTS_PER_TRANSACTION: 100,

  MAX_REQUEST_BYTES: 2.5 * 1024 * 1024,
} as const;

export const BULK_REGISTRATION_FINAL_STATUSES = [
  "COMPLETED",
  "PARTIALLY_COMPLETED",
  "FAILED",
] as const;

export const BULK_REGISTRATION_STATUS_LABELS = {
  COMPLETED: "Registration completed",

  PARTIALLY_COMPLETED: "Registration partially completed",

  FAILED: "Registration failed",
} as const;