export const PUBLIC_VERIFICATION_CONFIG = {
  ENDPOINT: "/api/public/id-cards/verify",

  PAGE_PATH: "/verify/card",

  MAX_REQUEST_BYTES: 1024,

  REQUEST_TIMEOUT_MS: 15000,

  DEFAULT_RETRY_AFTER_SECONDS: 60,

  RATE_LIMIT_SECRET_BYTES: 32,
} as const;

export const PUBLIC_VERIFICATION_STATUSES = [
  "VALID",
  "INVALID",
  "MISSING_TOKEN",
  "RATE_LIMITED",
  "UNAVAILABLE",
] as const;

export const PUBLIC_VERIFICATION_MESSAGES = {
  VALID:
    "This NPCMS participant ID card is currently valid.",

  INVALID:
    "This ID card could not be verified or is no longer valid.",

  MISSING_TOKEN:
    "Scan the QR code on an official NPCMS participant ID card to continue.",

  RATE_LIMITED:
    "Too many verification requests. Please wait before trying again.",

  UNAVAILABLE:
    "The verification service is temporarily unavailable. Please try again.",
} as const;

export const PUBLIC_VERIFICATION_HEADERS = {
  "Cache-Control":
    "private, no-store, max-age=0",

  "X-Content-Type-Options":
    "nosniff",

  "Referrer-Policy":
    "no-referrer",

  "Cross-Origin-Resource-Policy":
    "same-origin",

  "X-Robots-Tag":
    "noindex, nofollow, noarchive",
} as const;