"use client";

import {
  Unzip,
  UnzipInflate,
} from "fflate";

import {
  ZIP_UPLOAD_LIMITS as LIMITS,
  ZIP_SUPPORTED_IMAGE_TYPES,
} from "../constants/zip-upload.constants";

import type {
  ZipExtractionIssue,
  ZipExtractionOptions,
  ZipExtractionResult,
} from "../types/zip-upload.types";


function checkCancellation(
  signal?: AbortSignal
) {
  if (signal?.aborted) {
    throw new DOMException(
      "ZIP extraction cancelled.",
      "AbortError"
    );
  }
}


function validateArchivePath(
  rawPath: string
): string[] {
  if (
    !rawPath ||
    rawPath.length > LIMITS.MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/.test(rawPath)
  ) {
    throw new Error(
      "Archive contains an invalid file path."
    );
  }

  const path = rawPath
    .normalize("NFC")
    .replace(/\\/g, "/");

  if (
    path.startsWith("/") ||
    /^[a-zA-Z]:/.test(path)
  ) {
    throw new Error(
      "Absolute archive paths are not permitted."
    );
  }

  const segments = path
    .split("/")
    .filter(Boolean);

  if (
    segments.length === 0 ||
    segments.length >
      LIMITS.MAX_DIRECTORY_DEPTH + 1 ||
    segments.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        /[:*?"<>|]/.test(segment) ||
        segment.length >
          LIMITS.MAX_FILENAME_LENGTH
    )
  ) {
    throw new Error(
      "Archive contains an unsafe file path."
    );
  }

  return segments;
}


function isSystemFile(
  segments: string[]
) {
  return segments.some(
    (segment) =>
      segment.startsWith(".") ||
      segment === "__MACOSX" ||
      segment.toLowerCase() === "thumbs.db" ||
      segment.toLowerCase() === "desktop.ini"
  );
}


function getImageContentType(
  filename: string
): string | null {
  const extension = filename
    .split(".")
    .pop()
    ?.toLowerCase();

  if (!extension) {
    return null;
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      ZIP_SUPPORTED_IMAGE_TYPES,
      extension
    )
  ) {
    return null;
  }

  return ZIP_SUPPORTED_IMAGE_TYPES[
    extension as keyof typeof ZIP_SUPPORTED_IMAGE_TYPES
  ];
}


async function validateZipFile(
  archive: File
) {
  if (
    !archive.name
      .toLowerCase()
      .endsWith(".zip")
  ) {
    throw new Error(
      "Please select a ZIP archive."
    );
  }

  if (
    archive.size < 4 ||
    archive.size > LIMITS.MAX_ARCHIVE_SIZE
  ) {
    throw new Error(
      "ZIP archives must not exceed 100 MB."
    );
  }

  const header = new Uint8Array(
    await archive
      .slice(0, 4)
      .arrayBuffer()
  );

  const validSignature =
    header[0] === 0x50 &&
    header[1] === 0x4b &&
    (
      (
        header[2] === 0x03 &&
        header[3] === 0x04
      ) ||
      (
        header[2] === 0x05 &&
        header[3] === 0x06
      )
    );

  if (!validSignature) {
    throw new Error(
      "The selected file is not a supported ZIP archive."
    );
  }
}


export async function extractPhotoZip(
  archive: File,

  options: ZipExtractionOptions = {}
): Promise<ZipExtractionResult> {
  const {
    signal,
    onProgress,
  } = options;

  checkCancellation(signal);

  await validateZipFile(archive);

  const files: File[] = [];

  const issues: ZipExtractionIssue[] = [];

  const filenames = new Set<string>();

  let totalExtractedBytes = 0;

  let processedBytes = 0;

  let entryCount = 0;

  let imageEntryCount = 0;

  let skippedFiles = 0;

  let pendingEntries = 0;


  function addIssue(
    issue: ZipExtractionIssue
  ) {
    if (
      issues.length <
      LIMITS.MAX_REPORTED_ISSUES
    ) {
      issues.push(issue);
    }
  }


  function reportProgress(
    completed = false
  ) {
    onProgress?.({
      stage: completed
        ? "COMPLETED"
        : "EXTRACTING",

      processedBytes,

      totalBytes: archive.size,

      extractedFiles: files.length,

      skippedFiles,

      percentage: completed
        ? 100
        : Math.min(
            99,
            Math.round(
              (processedBytes /
                archive.size) * 100
            )
          ),
    });
  }


  const unzip = new Unzip((entry) => {
    checkCancellation(signal);

    entryCount += 1;

    if (
      entryCount >
      LIMITS.MAX_ARCHIVE_ENTRIES
    ) {
      throw new Error(
        "Archive contains too many entries."
      );
    }

    const segments =
      validateArchivePath(entry.name);

    const filename =
      segments[segments.length - 1];

    // Directory entries are not photographs.
    if (
      entry.name.endsWith("/") ||
      entry.name.endsWith("\\")
    ) {
      return;
    }

    if (isSystemFile(segments)) {
      skippedFiles += 1;

      addIssue({
        filename,

        code: "SYSTEM_FILE",

        message:
          "System-generated file ignored.",
      });

      return;
    }

    const contentType =
      getImageContentType(filename);

    if (!contentType) {
      skippedFiles += 1;

      addIssue({
        filename,

        code: "UNSUPPORTED_FILE",

        message:
          "Only JPG, JPEG, PNG and WebP photographs are supported.",
      });

      return;
    }

    imageEntryCount += 1;

    if (
      imageEntryCount >
      LIMITS.MAX_EXTRACTED_FILES
    ) {
      throw new Error(
        "Archive contains more than 500 photographs."
      );
    }

    if (
      entry.originalSize !== undefined &&
      entry.originalSize >
        LIMITS.MAX_FILE_SIZE
    ) {
      throw new Error(
        "Archive contains a photograph larger than 5 MB."
      );
    }

    const matchingKey = filename
      .normalize("NFC")
      .trim()
      .toLowerCase();

    if (filenames.has(matchingKey)) {
      addIssue({
        filename,

        code: "DUPLICATE_FILENAME",

        message:
          "Another photograph has the same filename.",
      });

      // Preserve both photographs so the
      // existing selection engine can flag
      // duplicate filenames for review.
    }

    filenames.add(matchingKey);

    let extractedSize = 0;

    const chunks: Uint8Array<ArrayBuffer>[] =
      [];

    pendingEntries += 1;

    entry.ondata = (
      error,
      data,
      final
    ) => {
      checkCancellation(signal);

      if (error) {
        throw new Error(
          "Archive extraction failed. The ZIP may be corrupted or encrypted."
        );
      }

      extractedSize += data.byteLength;

      totalExtractedBytes +=
        data.byteLength;

      if (
        extractedSize >
        LIMITS.MAX_FILE_SIZE
      ) {
        throw new Error(
          "An extracted photograph exceeds 5 MB."
        );
      }

      if (
        totalExtractedBytes >
        LIMITS.MAX_TOTAL_EXTRACTED_SIZE
      ) {
        throw new Error(
          "Archive exceeds the maximum extracted size."
        );
      }

      if (data.byteLength > 0) {
        // Copy the chunk so that its backing
        // buffer is owned by this extraction.
        chunks.push(
          new Uint8Array(data)
        );
      }

      if (!final) {
        return;
      }

      pendingEntries -= 1;

      if (extractedSize === 0) {
        skippedFiles += 1;

        addIssue({
          filename,

          code: "EMPTY_FILE",

          message:
            "Empty photograph ignored.",
        });

        return;
      }

      files.push(
        new File(
          chunks,

          filename,

          {
            type: contentType,

            lastModified:
              archive.lastModified,
          }
        )
      );

      reportProgress();
    };

    entry.start();
  });


  unzip.register(UnzipInflate);

  try {
    for (
      let offset = 0;
      offset < archive.size;
      offset += LIMITS.READ_CHUNK_SIZE
    ) {
      checkCancellation(signal);

      const end = Math.min(
        offset + LIMITS.READ_CHUNK_SIZE,
        archive.size
      );

      const chunk = new Uint8Array(
        await archive
          .slice(offset, end)
          .arrayBuffer()
      );

      checkCancellation(signal);

      unzip.push(
        chunk,
        end === archive.size
      );

      processedBytes = end;

      reportProgress();

      // Yield periodically so the interface
      // can process cancellation requests.
      if (
        offset %
          (LIMITS.READ_CHUNK_SIZE * 16) ===
        0
      ) {
        await new Promise<void>(
          (resolve) =>
            setTimeout(resolve, 0)
        );
      }
    }

    checkCancellation(signal);

    if (pendingEntries !== 0) {
      throw new Error(
        "Archive extraction ended unexpectedly."
      );
    }

    if (files.length === 0) {
      throw new Error(
        "No supported photographs were found in the archive."
      );
    }

    reportProgress(true);

    return {
      archiveName: archive.name,

      archiveSize: archive.size,

      files,

      totalExtractedBytes,

      skippedFiles,

      issues,
    };
  } catch (error) {
    // Never return a partially extracted
    // archive after a fatal error.
    files.length = 0;

    throw error;
  }
}