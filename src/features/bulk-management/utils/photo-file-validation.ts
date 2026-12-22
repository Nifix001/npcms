import {
  PHOTO_SELECTION_LIMITS,
  SUPPORTED_PHOTO_EXTENSIONS,
} from "../constants/photo-selection.constants";

import type {
  PhotoSelectionIssue,
  PhotoValidationResult,
  SupportedPhotoMimeType,
} from "../types/photo-selection.types";

export function normalizePhotoFilename(
  filename: string
): string {
  return filename
    .normalize("NFC")
    .trim()
    .toLowerCase();
}

function getFileExtension(
  filename: string
): string {
  const index = filename.lastIndexOf(".");

  if (index < 0) {
    return "";
  }

  return filename
    .slice(index + 1)
    .toLowerCase();
}

function getExpectedMimeType(
  extension: string
): SupportedPhotoMimeType | null {
  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";

    case "png":
      return "image/png";

    case "webp":
      return "image/webp";

    default:
      return null;
  }
}

async function detectImageSignature(
  file: File
): Promise<SupportedPhotoMimeType | null> {
  const bytes = new Uint8Array(
    await file.slice(0, 16).arrayBuffer()
  );

  // JPEG signature
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG signature
  const pngSignature = [
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
  ];

  if (
    bytes.length >= 8 &&
    pngSignature.every(
      (value, index) =>
        bytes[index] === value
    )
  ) {
    return "image/png";
  }

  // WebP signature: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

async function readImageDimensions(
  file: File
): Promise<{
  width: number;
  height: number;
}> {
  if (
    typeof createImageBitmap === "function"
  ) {
    const bitmap =
      await createImageBitmap(file);

    try {
      return {
        width: bitmap.width,

        height: bitmap.height,
      };
    } finally {
      bitmap.close();
    }
  }

  const url = URL.createObjectURL(file);

  try {
    return await new Promise(
      (resolve, reject) => {
        const image = new Image();

        image.onload = () => {
          resolve({
            width: image.naturalWidth,

            height: image.naturalHeight,
          });
        };

        image.onerror = () => {
          reject(
            new Error("Invalid image.")
          );
        };

        image.src = url;
      }
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function validatePhotoFile(
  file: File
): Promise<PhotoValidationResult> {
  const issues: PhotoSelectionIssue[] = [];

  const filename = file.name
    .normalize("NFC")
    .trim();

  const matchingKey =
    normalizePhotoFilename(filename);

  const extension =
    getFileExtension(filename);

  const expectedMimeType =
    getExpectedMimeType(extension);

  if (file.size === 0) {
    issues.push({
      code: "EMPTY_FILE",

      message: "The photograph is empty.",
    });
  }

  if (
    !filename ||
    filename.length >
      PHOTO_SELECTION_LIMITS.MAX_FILENAME_LENGTH ||
    /[<>:"/\\|?*\u0000-\u001f\u007f]/.test(
      filename
    ) ||
    filename.startsWith(".") ||
    filename.endsWith(".")
  ) {
    issues.push({
      code: "INVALID_FILENAME",

      message:
        "The photograph has an invalid filename.",
    });
  }

  if (
    !SUPPORTED_PHOTO_EXTENSIONS.some(
      (value) => value === extension
    )
  ) {
    issues.push({
      code: "UNSUPPORTED_FORMAT",

      message:
        "Only JPG, JPEG, PNG and WebP photographs are supported.",
    });
  }

  if (
    file.size >
    PHOTO_SELECTION_LIMITS.MAX_FILE_SIZE
  ) {
    issues.push({
      code: "FILE_TOO_LARGE",

      message:
        "The photograph exceeds the 5 MB file size limit.",
    });
  }

  if (issues.length > 0) {
    return {
      matchingKey,

      metadata: null,

      issues,
    };
  }

  try {
    const detectedMimeType =
      await detectImageSignature(file);

    if (
      !detectedMimeType ||
      detectedMimeType !== expectedMimeType ||
      (
        file.type &&
        file.type !== detectedMimeType
      )
    ) {
      return {
        matchingKey,

        metadata: null,

        issues: [
          {
            code: "INVALID_IMAGE_SIGNATURE",

            message:
              "The file contents do not match the photograph format.",
          },
        ],
      };
    }

    const dimensions =
      await readImageDimensions(file);

    if (
      dimensions.width <= 0 ||
      dimensions.height <= 0
    ) {
      throw new Error(
        "Invalid image dimensions."
      );
    }

    if (
      dimensions.width >
        PHOTO_SELECTION_LIMITS.MAX_IMAGE_WIDTH ||
      dimensions.height >
        PHOTO_SELECTION_LIMITS.MAX_IMAGE_HEIGHT ||
      dimensions.width * dimensions.height >
        PHOTO_SELECTION_LIMITS.MAX_IMAGE_PIXELS
    ) {
      return {
        matchingKey,

        metadata: null,

        issues: [
          {
            code: "IMAGE_DIMENSIONS_EXCEEDED",

            message:
              "The photograph exceeds the supported image dimensions.",
          },
        ],
      };
    }

    return {
      matchingKey,

      metadata: {
        width: dimensions.width,

        height: dimensions.height,

        contentType: detectedMimeType,
      },

      issues: [],
    };
  } catch {
    return {
      matchingKey,

      metadata: null,

      issues: [
        {
          code: "INVALID_IMAGE",

          message:
            "The photograph could not be decoded.",
        },
      ],
    };
  }
}