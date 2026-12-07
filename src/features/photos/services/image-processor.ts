
import {
  MAX_PHOTO_SIZE,
  type ProcessedPhoto,
} from "../types/photo.types";

async function detectImageType(
  file: Blob
): Promise<string | null> {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );

  // JPEG signature
  if (
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG signature
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP signature
  const riff = String.fromCharCode(
    ...bytes.slice(0, 4)
  );

  const webp = String.fromCharCode(
    ...bytes.slice(8, 12)
  );

  if (riff === "RIFF" && webp === "WEBP") {
    return "image/webp";
  }

  return null;
}

export async function processPassportPhoto(
  file: File
): Promise<ProcessedPhoto> {
  if (!file.size) {
    throw new Error("The image file is empty.");
  }

  if (file.size > MAX_PHOTO_SIZE) {
    throw new Error(
      "Photograph must not exceed 5 MB."
    );
  }

  if (!/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
    throw new Error(
      "Only JPG, JPEG, PNG and WebP images are supported."
    );
  }

  const detectedType = await detectImageType(file);

  if (!detectedType) {
    throw new Error(
      "The file does not contain a supported image."
    );
  }

  const expectedType = /\.(jpg|jpeg)$/i.test(file.name)
    ? "image/jpeg"
    : /\.png$/i.test(file.name)
      ? "image/png"
      : "image/webp";

  if (detectedType !== expectedType) {
    throw new Error(
      "Image content does not match its file extension."
    );
  }

  const source = new Blob(
    [file],
    { type: detectedType }
  );

  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(source);
  } catch {
    throw new Error(
      "The photograph could not be decoded."
    );
  }

  try {
    if (
      bitmap.width < 150 ||
      bitmap.height < 150
    ) {
      throw new Error(
        "Photograph must be at least 150 × 150 pixels."
      );
    }

    if (
      bitmap.width > 8000 ||
      bitmap.height > 8000 ||
      bitmap.width * bitmap.height > 24000000
    ) {
      throw new Error(
        "The photograph dimensions are too large."
      );
    }

    const scale = Math.min(
      600 / bitmap.width,
      800 / bitmap.height,
      1
    );

    const width = Math.max(
      1,
      Math.round(bitmap.width * scale)
    );

    const height = Math.max(
      1,
      Math.round(bitmap.height * scale)
    );

    const canvas = document.createElement("canvas");

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error(
        "Image processing is unavailable."
      );
    }

    // Prevent transparent PNG backgrounds
    // from becoming black when converted to JPEG.
    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      width,
      height
    );

    context.drawImage(
      bitmap,
      0,
      0,
      width,
      height
    );

    const blob = await new Promise<Blob>(
      (resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (!result) {
              reject(
                new Error(
                  "Unable to compress photograph."
                )
              );

              return;
            }

            resolve(result);
          },
          "image/jpeg",
          0.85
        );
      }
    );

    return {
      blob,
      width,
      height,
      originalFileName: file.name,
    };
  } finally {
    bitmap.close();
  }
}
