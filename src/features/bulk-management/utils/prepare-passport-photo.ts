import {
  BULK_PHOTO_UPLOAD_LIMITS as LIMITS,
} from "../constants/bulk-photo-upload.constants";

import type {
  PreparedPassportPhoto,
} from "../types/bulk-photo-upload.types";

import {
  validatePhotoFile,
} from "./photo-file-validation";

function encodeJpeg(
  canvas: HTMLCanvasElement,

  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(
            new Error(
              "Photograph compression failed."
            )
          );

          return;
        }

        resolve(blob);
      },

      "image/jpeg",

      quality
    );
  });
}

async function calculateSha256(
  blob: Blob
): Promise<string> {
  const buffer = await blob.arrayBuffer();

  const digest = await crypto.subtle.digest(
    "SHA-256",

    buffer
  );

  return Array.from(
    new Uint8Array(digest)
  )
    .map((byte) =>
      byte.toString(16).padStart(2, "0")
    )
    .join("");
}

export async function preparePassportPhoto(
  file: File
): Promise<PreparedPassportPhoto> {
  const validation =
    await validatePhotoFile(file);

  if (
    validation.issues.length > 0 ||
    !validation.metadata
  ) {
    throw new Error(
      "The selected photograph is invalid."
    );
  }

  const bitmap =
    await createImageBitmap(file);

  const canvas =
    document.createElement("canvas");

  try {
    const scale = Math.min(
      1,

      LIMITS.MAX_IMAGE_WIDTH /
        bitmap.width,

      LIMITS.MAX_IMAGE_HEIGHT /
        bitmap.height
    );

    canvas.width = Math.max(
      1,

      Math.round(bitmap.width * scale)
    );

    canvas.height = Math.max(
      1,

      Math.round(bitmap.height * scale)
    );

    const context =
      canvas.getContext("2d");

    if (!context) {
      throw new Error(
        "Image processing is unavailable."
      );
    }

    // JPEG does not support transparency.
    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.imageSmoothingEnabled = true;

    context.imageSmoothingQuality = "high";

    context.drawImage(
      bitmap,

      0,

      0,

      canvas.width,

      canvas.height
    );

    let quality = LIMITS.JPEG_QUALITY as number;

    let blob = await encodeJpeg(
      canvas,

      quality
    );

    while (
      blob.size > LIMITS.MAX_OUTPUT_BYTES &&
      quality > LIMITS.MIN_JPEG_QUALITY
    ) {
      quality = Math.max(
        LIMITS.MIN_JPEG_QUALITY,

        quality - 0.08
      );

      blob = await encodeJpeg(
        canvas,

        quality
      );
    }

    if (
      blob.size === 0 ||
      blob.size > LIMITS.MAX_OUTPUT_BYTES
    ) {
      throw new Error(
        "The photograph could not be compressed to the required size."
      );
    }

    const fileName =
      file.name.replace(/\.[^.]+$/, "") +
      ".jpg";

    return {
      blob,

      fileName,

      contentType: "image/jpeg",

      sizeBytes: blob.size,

      width: canvas.width,

      height: canvas.height,

      sha256: await calculateSha256(blob),
    };
  } finally {
    bitmap.close();

    canvas.width = 0;

    canvas.height = 0;
  }
}