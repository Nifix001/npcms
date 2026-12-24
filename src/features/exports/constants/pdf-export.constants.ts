export const PDF_EXPORT_LIMITS = {
  MAX_ROWS: 2000,

  MAX_COLUMNS: 18,

  MAX_FILE_SIZE_BYTES: 4 * 1024 * 1024,

  MAX_REQUEST_BYTES: 32 * 1024,
} as const;

export const PDF_EXPORT_BRANDING = {
  ORGANIZATION:
    "National Principal Cup Management System",

  SHORT_NAME: "NPCMS",

  PRIMARY_COLOR: "#14532D",

  SECONDARY_COLOR: "#166534",

  TEXT_COLOR: "#1E293B",

  MUTED_COLOR: "#64748B",

  BORDER_COLOR: "#E2E8F0",

  ALTERNATE_ROW_COLOR: "#F0FDF4",

  CONFIDENTIALITY_NOTICE:
    "Confidential - Authorized Administrative Use Only",
} as const;

export const PDF_PAGE_ORIENTATIONS = [
  "portrait",
  "landscape",
] as const;