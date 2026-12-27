export const BULK_ID_CARD_LIMITS = {
  MAX_SELECTION: 100,

  MAX_CARDS_PER_PDF: 8,

  ISSUANCE_CONCURRENCY: 3,

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 100,

  MAX_PDF_BYTES: 4 * 1024 * 1024,

  MAX_REQUEST_BYTES: 4096,

  A4_COLUMNS: 2,

  A4_ROWS: 4,

  A4_HORIZONTAL_MARGIN_MM: 15,

  A4_TOP_MARGIN_MM: 28,

  A4_HORIZONTAL_GAP_MM: 8,

  A4_VERTICAL_GAP_MM: 9,

  PRINT_ENDPOINT: "/api/id-cards/bulk-print",
} as const;

export const BULK_ID_CARD_FORMATS = [
  "CR80",
  "A4",
] as const;

export const BULK_ID_CARD_FORMAT_LABELS = {
  CR80: "CR80 — Individual card pages",

  A4: "A4 — Eight cards per sheet",
} as const;