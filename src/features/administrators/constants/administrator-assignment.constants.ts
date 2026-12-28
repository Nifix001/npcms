export const ADMINISTRATOR_ASSIGNMENT_LIMITS = {
  MAX_REASON_LENGTH: 500,
  MAX_HISTORY_RECORDS: 100,
} as const;

export const ADMINISTRATOR_ASSIGNMENT_REASONS = [
  "Administrative restructuring",
  "State administrator transfer",
  "Promotion to national administrator",
  "Reassignment to state administration",
  "Correction of incorrect assignment",
  "Operational requirements",
  "Other",
] as const;

export const ADMINISTRATOR_ASSIGNMENT_MESSAGES = {
  SUCCESS:
    "Administrator assignment updated successfully.",

  NO_CHANGE:
    "Select a different role or state.",

  PENDING_INVITATION:
    "This administrator must complete invitation acceptance before their assignment can be changed.",

  STALE_ASSIGNMENT:
    "The assignment may have changed. Refresh the page before trying again.",

  INVALID_RESPONSE:
    "The assignment service returned an unexpected response.",

  ACCESS_DENIED:
    "You are not authorized to manage this administrator.",
} as const;