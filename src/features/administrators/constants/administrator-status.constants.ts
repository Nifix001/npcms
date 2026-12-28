export const ADMINISTRATOR_STATUS_LIMITS = {
  MAX_REASON_LENGTH: 500,
  MAX_HISTORY_RECORDS: 100,
} as const;

export const ADMINISTRATOR_STATUS_MESSAGES = {
  ACTIVATED:
    "Administrator account activated successfully.",

  DEACTIVATED:
    "Administrator account deactivated successfully.",

  CONFLICT:
    "The account details have changed or the requested operation is currently unavailable. Refresh the page and review the account.",

  INVALID_RESPONSE:
    "The account status service returned an unexpected response.",

  PENDING_INVITATION:
    "This account has an unresolved invitation. Resolve the invitation before changing its account status.",

  INCONSISTENT_STATUS:
    "The profile and membership activation flags are inconsistent. This account requires administrative reconciliation.",

  ACTIVATION_BLOCKED:
    "This account does not currently meet the activation requirements.",
} as const;

export const ADMINISTRATOR_DEACTIVATION_REASONS = [
  "End of administrative appointment",
  "Administrative restructuring",
  "Temporary suspension",
  "Security review",
  "Unauthorized account activity",
  "Other",
] as const;

export const ADMINISTRATOR_ACTIVATION_REASONS = [
  "Administrative reinstatement",
  "Security review completed",
  "New administrative appointment",
  "Temporary suspension ended",
  "Other",
] as const;