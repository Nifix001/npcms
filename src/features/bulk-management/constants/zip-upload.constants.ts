export const ZIP_UPLOAD_LIMITS = {
  MAX_ARCHIVE_SIZE: 100 * 1024 * 1024,

  MAX_EXTRACTED_FILES: 500,

  MAX_ARCHIVE_ENTRIES: 2000,

  MAX_FILE_SIZE: 5 * 1024 * 1024,

  MAX_TOTAL_EXTRACTED_SIZE:
    500 * 1024 * 1024,

  MAX_FILENAME_LENGTH: 255,

  MAX_PATH_LENGTH: 1024,

  MAX_DIRECTORY_DEPTH: 10,

  READ_CHUNK_SIZE: 64 * 1024,

  MAX_REPORTED_ISSUES: 100,
} as const;


export const ZIP_SUPPORTED_IMAGE_TYPES = {
  jpg: "image/jpeg",

  jpeg: "image/jpeg",

  png: "image/png",

  webp: "image/webp",
} as const;


export const ZIP_UPLOAD_STAGES = [
  "READING",
  "EXTRACTING",
  "COMPLETED",
] as const;