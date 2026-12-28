export const ID_CARD_REPLACEMENT_REASONS = [
  {
    value: "LOST",
    label: "Lost card",
  },
  {
    value: "DAMAGED",
    label: "Damaged card",
  },
  {
    value: "DETAILS_UPDATED",
    label: "Participant details updated",
  },
  {
    value: "PREVIOUSLY_REVOKED",
    label: "Previously revoked card",
  },
  {
    value: "SECURITY_CONCERN",
    label: "Security concern",
  },
  {
    value: "OTHER",
    label: "Other reason",
  },
] as const;

export const ID_CARD_REVOCATION_REASONS = [
  {
    value: "LOST",
    label: "Lost or stolen card",
  },
  {
    value: "INCORRECT_DETAILS",
    label: "Incorrect participant details",
  },
  {
    value: "SECURITY_CONCERN",
    label: "Security concern",
  },
  {
    value: "ADMINISTRATIVE",
    label: "Administrative decision",
  },
  {
    value: "OTHER",
    label: "Other reason",
  },
] as const;

export const ID_CARD_LIFECYCLE_LIMITS = {
  MAX_REASON_LENGTH: 500,

  MAX_HISTORY_CARDS: 50,

  MAX_EVENTS_PER_CARD: 100,
} as const;

export const ID_CARD_LIFECYCLE_MESSAGES = {
  REISSUED:
    "Replacement ID card issued successfully.",

  REUSED:
    "The previously issued replacement card was recovered.",

  REVOKED:
    "The ID card has been revoked.",

  EXPIRED:
    "The ID card has expired.",

  INELIGIBLE:
    "The participant must satisfy all ID card eligibility requirements.",

  HISTORY_ERROR:
    "Unable to load ID card history.",
} as const;