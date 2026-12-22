import {
  BULK_MANAGEMENT_LIMITS,
} from "./bulk-management.constants";

export const PHOTO_SELECTION_LIMITS = {
  MAX_FILES:
    BULK_MANAGEMENT_LIMITS.MAX_PHOTOS_PER_JOB,

  MAX_FILE_SIZE: 5 * 1024 * 1024,

  MAX_TOTAL_SIZE: 500 * 1024 * 1024,

  MAX_FILENAME_LENGTH: 255,

  MAX_IMAGE_WIDTH: 6000,

  MAX_IMAGE_HEIGHT: 6000,

  MAX_IMAGE_PIXELS: 24_000_000,

  PAGE_SIZE: 20,
} as const;

export const SUPPORTED_PHOTO_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export const SUPPORTED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PHOTO_FILE_ACCEPT = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  "image/jpeg",
  "image/png",
  "image/webp",
].join(",");

export const PHOTO_SELECTION_ERROR_CODES = [
  "EMPTY_FILE",
  "INVALID_FILENAME",
  "UNSUPPORTED_FORMAT",
  "FILE_TOO_LARGE",
  "INVALID_IMAGE_SIGNATURE",
  "INVALID_IMAGE",
  "IMAGE_DIMENSIONS_EXCEEDED",
  "DUPLICATE_FILENAME",
] as const;