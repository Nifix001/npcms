
import {
  MAX_DOCUMENT_SIZE,
  type ValidatedDocument,
} from "../types/document.types";

async function detectDocumentType(
  file: Blob
): Promise<string | null> {
  const bytes = new Uint8Array(
    await file.slice(0, 12).arrayBuffer()
  );

  const header = String.fromCharCode(
    ...bytes.slice(0, 5)
  );

  // PDF signature
  if (header === "%PDF-") {
    return "application/pdf";
  }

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

  return null;
}

export async function validateDocument(
  file: File
): Promise<ValidatedDocument> {
  if (!file.size) {
    throw new Error(
      "The selected document is empty."
    );
  }

  if (file.size > MAX_DOCUMENT_SIZE) {
    throw new Error(
      "Document must not exceed 10 MB."
    );
  }

  const extension = file.name
    .split(".")
    .pop()
    ?.toLowerCase();

  const expectedTypes: Record<
    string,
    string
  > = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
  };

  const expectedType =
    expectedTypes[extension ?? ""];

  if (!expectedType) {
    throw new Error(
      "Only PDF, JPG, JPEG and PNG documents are supported."
    );
  }

  const detectedType =
    await detectDocumentType(file);

  if (
    !detectedType ||
    detectedType !== expectedType
  ) {
    throw new Error(
      "Document content does not match its file extension."
    );
  }

  const blob = new Blob(
    [file],
    {
      type: detectedType,
    }
  );

  if (detectedType.startsWith("image/")) {
    let bitmap: ImageBitmap;

    try {
      bitmap = await createImageBitmap(blob);
    } catch {
      throw new Error(
        "The selected image could not be decoded."
      );
    }

    try {
      if (
        bitmap.width > 8000 ||
        bitmap.height > 8000 ||
        bitmap.width * bitmap.height >
          24000000
      ) {
        throw new Error(
          "Document image dimensions are too large."
        );
      }
    } finally {
      bitmap.close();
    }
  }

  return {
    fileName: file.name,
    contentType: detectedType,
    size: blob.size,
    blob,
  };
}
