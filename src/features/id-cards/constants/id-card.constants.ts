export const ID_CARD_STATUSES = [
  "ACTIVE",
  "REVOKED",
  "SUPERSEDED",
  "EXPIRED",
] as const;

export const ID_CARD_EVENT_TYPES = [
  "ISSUED",
  "REVOKED",
  "SUPERSEDED",
  "EXPIRED",
  "PRINT_REQUESTED",
] as const;

export const ID_CARD_STATUS_LABELS = {
  ACTIVE: "Active",
  REVOKED: "Revoked",
  SUPERSEDED: "Superseded",
  EXPIRED: "Expired",
} as const;

export const ID_CARD_EVENT_LABELS = {
  ISSUED: "Card issued",
  REVOKED: "Card revoked",
  SUPERSEDED: "Card replaced",
  EXPIRED: "Card expired",
  PRINT_REQUESTED: "Print requested",
} as const;

export const ID_CARD_STATUS_DESCRIPTIONS = {
  ACTIVE:
    "The card has been issued and may be used while its validity and participant eligibility remain current.",

  REVOKED:
    "The card has been invalidated and can no longer be used.",

  SUPERSEDED:
    "The card has been replaced by a newer version.",

  EXPIRED:
    "The card validity period has ended.",
} as const;

export const ID_CARD_LIMITS = {
  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 100,

  MAX_PAGE: 10000,

  MAX_REASON_LENGTH: 500,

  MAX_SEARCH_LENGTH: 100,

  MAX_CARD_NUMBER_LENGTH: 80,
} as const;

export const ID_CARD_DIMENSIONS = {
  WIDTH_MM: 85.6,

  HEIGHT_MM: 53.98,

  PRINT_DPI: 300,

  WIDTH_PX: 1011,

  HEIGHT_PX: 638,
} as const;

export const ID_CARD_BRANDING = {
  ORGANIZATION_NAME:
    "National Principal Cup Management System",

  SHORT_NAME: "NPCMS",

  CARD_TITLE: "Official Participant ID",

  PRIMARY_COLOR: "#14532D",

  SECONDARY_COLOR: "#166534",

  TEXT_COLOR: "#0F172A",

  BACKGROUND_COLOR: "#FFFFFF",
} as const;