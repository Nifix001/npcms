
export const SUPPORTED_PASSPORT_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
] as const;

export const MAX_PASSPORT_FILENAME_LENGTH = 255;

export type PassportFilenameResult =
  | {
      valid: true;
      filename: string | null;
      matchingKey: string | null;
    }
  | {
      valid: false;
      error: string;
    };

export function validatePassportFilename(
  value: unknown
): PassportFilenameResult {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return {
      valid: true,
      filename: null,
      matchingKey: null,
    };
  }

  if (typeof value !== "string") {
    return {
      valid: false,
      error: "Passport filename must be text.",
    };
  }

  const filename = value.trim().normalize("NFC");

  if (!filename) {
    return {
      valid: true,
      filename: null,
      matchingKey: null,
    };
  }

  if (
    filename.length >
    MAX_PASSPORT_FILENAME_LENGTH
  ) {
    return {
      valid: false,
      error: "Passport filename is too long.",
    };
  }

  if (
    /[<>:"/\\|?*\x00-\x1F\x7F]/.test(filename)
  ) {
    return {
      valid: false,
      error:
        "Passport filename contains unsupported characters or a folder path.",
    };
  }

  if (
    filename.startsWith(".") ||
    filename.endsWith(".")
  ) {
    return {
      valid: false,
      error: "Invalid passport filename.",
    };
  }

  const extensionIndex =
    filename.lastIndexOf(".");

  if (extensionIndex <= 0) {
    return {
      valid: false,
      error:
        "Passport filename must include an image extension.",
    };
  }

  const extension = filename
    .slice(extensionIndex)
    .toLowerCase();

  const supported =
    SUPPORTED_PASSPORT_EXTENSIONS.some(
      (item) => item === extension
    );

  if (!supported) {
    return {
      valid: false,
      error:
        "Passport photographs must use JPG, JPEG, PNG or WEBP format.",
    };
  }

  return {
    valid: true,
    filename,
    matchingKey: filename.toLowerCase(),
  };
}

export function normalizePassportFilename(
  value: unknown
): string | null {
  const result =
    validatePassportFilename(value);

  if (!result.valid) {
    return null;
  }

  return result.matchingKey;
}

export interface PassportFilenameEntry {
  rowNumber: number;
  filename: unknown;
}

export interface DuplicatePassportFilename {
  matchingKey: string;
  rowNumbers: number[];
}

export function findDuplicatePassportFilenames(
  entries: PassportFilenameEntry[]
): DuplicatePassportFilename[] {
  const filenames =
    new Map<string, number[]>();

  for (const entry of entries) {
    const key = normalizePassportFilename(
      entry.filename
    );

    if (!key) continue;

    const rows = filenames.get(key) ?? [];

    rows.push(entry.rowNumber);

    filenames.set(key, rows);
  }

  return Array.from(filenames.entries())
    .filter(([, rows]) => rows.length > 1)
    .map(([matchingKey, rowNumbers]) => ({
      matchingKey,
      rowNumbers,
    }));
}
