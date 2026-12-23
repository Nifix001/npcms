import "server-only";

import {
  createHash,
  timingSafeEqual,
} from "node:crypto";

import sharp from "sharp";

import {
  BULK_PHOTO_UPLOAD_LIMITS as LIMITS,
} from "../constants/bulk-photo-upload.constants";

interface VerificationInput {
  blob: Blob;

  expectedSize: number;

  expectedHash: string;
}

export interface VerifiedPassportPhoto {
  sha256: string;

  sizeBytes: number;

  width: number;

  height: number;

  contentType: "image/jpeg";
}

export async function verifyStoredPassportPhoto({
  blob,
  expectedSize,
  expectedHash,
}: VerificationInput): Promise<VerifiedPassportPhoto> {
  if (
    !Number.isSafeInteger(expectedSize) ||
    expectedSize < 1 ||
    expectedSize > LIMITS.MAX_OUTPUT_BYTES ||
    blob.size !== expectedSize
  ) {
    throw new Error(
      "Photograph size verification failed."
    );
  }

  if (!/^[a-f0-9]{64}$/.test(expectedHash)) {
    throw new Error(
      "Invalid expected photograph hash."
    );
  }

  const buffer = Buffer.from(
    await blob.arrayBuffer()
  );

  const actualHash = createHash("sha256")
    .update(buffer)
    .digest("hex");

  if (
    !timingSafeEqual(
      Buffer.from(actualHash, "hex"),
      Buffer.from(expectedHash, "hex")
    )
  ) {
    throw new Error(
      "Photograph integrity verification failed."
    );
  }

  const maxPixels =
    LIMITS.MAX_IMAGE_WIDTH *
    LIMITS.MAX_IMAGE_HEIGHT;

  const image = sharp(buffer, {
    failOn: "warning",

    limitInputPixels: maxPixels,
  });

  const metadata = await image.metadata();

  if (
    metadata.format !== "jpeg" ||
    !metadata.width ||
    !metadata.height ||
    metadata.width > LIMITS.MAX_IMAGE_WIDTH ||
    metadata.height > LIMITS.MAX_IMAGE_HEIGHT ||
    (metadata.pages ?? 1) !== 1
  ) {
    throw new Error(
      "Invalid passport photograph format or dimensions."
    );
  }

  if (
    metadata.exif ||
    metadata.xmp ||
    metadata.iptc
  ) {
    throw new Error(
      "Unexpected embedded photograph metadata."
    );
  }

  // Force full image decoding rather than
  // trusting only the image header.
  await image
    .raw()
    .toBuffer();

  return {
    sha256: actualHash,

    sizeBytes: buffer.length,

    width: metadata.width,

    height: metadata.height,

    contentType: "image/jpeg",
  };
}