export const PHOTO_MATCHING_LIMITS = {
  DATABASE_PAGE_SIZE: 500,

  DATABASE_BATCH_SIZE: 200,

  MAX_PARTICIPANT_CANDIDATES: 20000,

  SEARCH_RESULT_LIMIT: 30,

  PREVIEW_PAGE_SIZE: 15,
} as const;

export const PHOTO_MATCH_STATUSES = [
  "MATCHED",
  "UNMATCHED",
  "CONFLICT",
] as const;

export const PHOTO_MATCH_METHODS = [
  "REGISTRATION_ID",
  "EXCEL_FILENAME",
  "MANUAL",
] as const;

export const PHOTO_MATCH_METHOD_LABELS = {
  REGISTRATION_ID: "Registration ID",

  EXCEL_FILENAME: "Excel filename",

  MANUAL: "Manual assignment",
} as const;

export const PHOTO_MATCH_STATUS_LABELS = {
  MATCHED: "Matched",

  UNMATCHED: "Unmatched",

  CONFLICT: "Requires review",
} as const;