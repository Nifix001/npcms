import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ProcessedPhoto } from "../types/photo.types";
import { MAX_PHOTO_SIZE } from "../types/photo.types";
import {
  extractPhotoZipRegistrationIds,
  parsePhotoZip,
} from "./zip-parser";
import { processPassportPhoto } from "./image-processor";

vi.mock("./image-processor", () => ({
  processPassportPhoto: vi.fn(),
}));

type ZipParticipant = Parameters<typeof parsePhotoZip>[1][number];

const participant: ZipParticipant = {
  id: "00000000-0000-4000-8000-000000000001",
  registrationId: "REG-001",
  surname: "Adebayo",
  firstName: "Tola",
  otherNames: "",
  stateId: "LA",
  schoolName: "Example School",
  passportPhoto: "",
};

const processedPhoto: ProcessedPhoto = {
  blob: new Blob(["processed-photo"], { type: "image/jpeg" }),
  width: 300,
  height: 400,
  originalFileName: "REG-001.jpg",
};

async function makeZip(
  entries: Record<string, string | Uint8Array>
): Promise<File> {
  const zip = new JSZip();

  for (const [name, content] of Object.entries(entries)) {
    zip.file(name, content);
  }

  const blob = await zip.generateAsync({ type: "blob" });

  return new File([blob], "photos.zip", {
    type: "application/zip",
  });
}

describe("photo ZIP parser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(processPassportPhoto).mockResolvedValue(processedPhoto);
  });

  it("rejects files without a ZIP extension", async () => {
    const file = new File(["not a zip"], "photos.txt");

    await expect(
      extractPhotoZipRegistrationIds(file)
    ).rejects.toThrow("Only ZIP files are supported.");
  });

  it("extracts unique IDs and ignores hidden and non-image entries", async () => {
    const file = await makeZip({
      "REG-001.JPG": "image-one",
      "folder/reg-002.png": "image-two",
      "__MACOSX/._REG-003.jpg": "metadata",
      "folder/.hidden.jpg": "hidden",
      "readme.txt": "not an image",
    });

    await expect(
      extractPhotoZipRegistrationIds(file)
    ).resolves.toEqual(["REG-001", "REG-002"]);
  });

  it("rejects archives without valid image filenames", async () => {
    const file = await makeZip({
      "readme.txt": "instructions",
      "folder/.hidden.jpg": "hidden",
    });

    await expect(
      extractPhotoZipRegistrationIds(file)
    ).rejects.toThrow(
      "The ZIP archive contains no valid participant image filenames."
    );
  });

  it("matches accessible participants and marks unknown IDs as unmatched", async () => {
    const file = await makeZip({
      "REG-001.jpg": "image-one",
      "UNKNOWN-999.png": "image-two",
      "notes.txt": "not an image",
    });

    const results = await parsePhotoZip(file, [participant]);

    expect(results).toHaveLength(3);
    expect(results[0]).toMatchObject({
      registrationId: "REG-001",
      participantId: participant.id,
      participantName: "Adebayo Tola",
      status: "MATCHED",
      message: "Ready for upload.",
    });
    expect(results[0].photo).toEqual(processedPhoto);

    expect(results[1]).toMatchObject({
      registrationId: "UNKNOWN-999",
      participantId: null,
      participantName: "",
      status: "UNMATCHED",
      message: "No accessible participant matches this filename.",
    });

    expect(results[2]).toMatchObject({
      registrationId: null,
      status: "INVALID",
      message: "Unsupported image format.",
    });
  });

  it("requires confirmation when a participant already has a photo", async () => {
    const file = await makeZip({ "REG-001.jpg": "image-one" });
    const existingParticipant = {
      ...participant,
      passportPhoto: "supabase-document:existing-photo-id",
    };

    const [result] = await parsePhotoZip(file, [existingParticipant]);

    expect(result).toMatchObject({
      status: "REPLACEMENT_REQUIRED",
      message: "Participant already has a photograph.",
      expectedReference: "supabase-document:existing-photo-id",
    });
  });

  it("marks all matching entries as duplicates", async () => {
    const file = await makeZip({
      "REG-001.jpg": "first-image",
      "folder/REG-001.png": "second-image",
    });

    const results = await parsePhotoZip(file, [participant]);

    expect(results.map((result) => result.status)).toEqual([
      "DUPLICATE",
      "DUPLICATE",
    ]);
    expect(results.every((result) => result.photo === null)).toBe(true);
    expect(processPassportPhoto).toHaveBeenCalledTimes(1);
  });

  it("rejects an extracted image larger than the per-photo limit", async () => {
    const oversizedImage = new Uint8Array(MAX_PHOTO_SIZE + 1);
    const file = await makeZip({ "REG-001.jpg": oversizedImage });

    const [result] = await parsePhotoZip(file, [participant]);

    expect(result.status).toBe("INVALID");
    expect(result.message).toBe("Individual image exceeds 5 MB.");
    expect(processPassportPhoto).not.toHaveBeenCalled();
  });

  it("reports image-processing failures as invalid items", async () => {
    vi.mocked(processPassportPhoto).mockRejectedValueOnce(
      new Error("The file does not contain a supported image.")
    );

    const file = await makeZip({ "REG-001.jpg": "invalid-image-data" });
    const [result] = await parsePhotoZip(file, [participant]);

    expect(result.status).toBe("INVALID");
    expect(result.message).toBe(
      "The file does not contain a supported image."
    );
    expect(result.photo).toBeNull();
  });
});
