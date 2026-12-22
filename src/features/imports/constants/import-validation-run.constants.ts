// Stay below the configured 3 MiB server-action body limit, leaving room
// for the action envelope. Spreadsheet and request limits are independent.
export const MAX_VALIDATION_REQUEST_BYTES = 2.5 * 1024 * 1024;
export const MAX_PREVIEW_ISSUES_PER_ROW = 4;
export const MAX_PREVIEW_ISSUES_TOTAL = 2000;
