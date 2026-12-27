export const ID_CARD_PRINT_FORMATS = [
  "CR80",
  "A4",
] as const;

export const ID_CARD_PRINT_FORMAT_LABELS = {
  CR80: "CR80 — Card printer",
  A4: "A4 — Standard printer",
} as const;

export const ID_CARD_PRINT_CONFIG = {
  CARD_WIDTH_MM: 85.6,

  CARD_HEIGHT_MM: 53.98,

  A4_WIDTH_MM: 210,

  A4_HEIGHT_MM: 297,

  POINTS_PER_INCH: 72,

  MM_PER_INCH: 25.4,

  TARGET_DPI: 300,

  MAX_PDF_BYTES: 4 * 1024 * 1024,

  MIME_TYPE: "application/pdf",

  ENDPOINT: "/api/id-cards/print",
} as const;

export const ID_CARD_PRINT_COLORS = {
  PRIMARY: "#14532D",

  SECONDARY: "#166534",

  TEXT: "#0F172A",

  MUTED: "#64748B",

  WHITE: "#FFFFFF",

  BORDER: "#CBD5E1",

  VERIFIED_BACKGROUND: "#DCFCE7",
} as const;