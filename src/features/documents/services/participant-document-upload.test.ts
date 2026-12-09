import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  reserve: vi.fn(),
  finalize: vi.fn(),
  cleanup: vi.fn(),
  getStatus: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/features/documents/actions/participant-document.actions", () => ({
  reserveParticipantDocumentUploadAction: mocks.reserve,
  finalizeParticipantDocumentUploadAction: mocks.finalize,
  cleanupParticipantDocumentAction: mocks.cleanup,
  getParticipantDocumentUploadStatusAction: mocks.getStatus,
}));

import {
  uploadParticipantDocument,
} from "./participant-document-upload";

const DOCUMENT_ID = "00000000-0000-4000-8000-000000000001";

const reservation = {
  document_id: DOCUMENT_ID,
  bucket_id: "participant-photos",
  object_path: "state/participant/PASSPORT_PHOTO/file.jpg",
};

function makeInput(
  overrides: Partial<Parameters<typeof uploadParticipantDocument>[0]> = {}
) {
  return {
    participantId: "00000000-0000-4000-8000-000000000002",
    type: "PASSPORT_PHOTO" as const,
    fileName: "passport.jpg",
    contentType: "image/jpeg",
    blob: new Blob(["photo"], { type: "image/jpeg" }),
    ...overrides,
  };
}

function configureStorageUpload(
  result = { error: null as { message: string } | null }
) {
  const upload = vi.fn().mockResolvedValue(result);
  const from = vi.fn().mockReturnValue({ upload });

  mocks.createClient.mockReturnValue({
    storage: { from },
  });

  return { upload, from };
}

describe("participant document upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", {});

    mocks.reserve.mockResolvedValue(reservation);
    mocks.finalize.mockResolvedValue({ success: true });
    mocks.cleanup.mockResolvedValue({ success: true });
    mocks.getStatus.mockResolvedValue({
      uploadStatus: "READY",
      isCurrent: true,
      replacedAt: null,
    });

    configureStorageUpload();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reserves, uploads and finalizes a passport photograph", async () => {
    const result = await uploadParticipantDocument(makeInput());

    expect(mocks.reserve).toHaveBeenCalledWith({
      participantId: makeInput().participantId,
      documentType: "PASSPORT_PHOTO",
      fileName: "passport.jpg",
      contentType: "image/jpeg",
      sizeBytes: 5,
    });

    expect(mocks.createClient().storage.from)
      .toHaveBeenCalledWith("participant-photos");

    expect(mocks.finalize).toHaveBeenCalledWith({
      documentId: DOCUMENT_ID,
    });

    expect(result).toEqual({
      documentId: DOCUMENT_ID,
      reference: `supabase-document:${DOCUMENT_ID}`,
    });

    expect(mocks.cleanup).not.toHaveBeenCalled();
  });

  it("rejects a content type not allowed for passport photographs", async () => {
    await expect(
      uploadParticipantDocument(
        makeInput({
          contentType: "application/pdf",
          blob: new Blob(["pdf"], { type: "application/pdf" }),
        })
      )
    ).rejects.toThrow("not allowed");

    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("rejects a passport photograph larger than 5 MiB", async () => {
    const oversizedBlob = new Blob([
      new Uint8Array(5 * 1024 * 1024 + 1),
    ]);

    await expect(
      uploadParticipantDocument(
        makeInput({ blob: oversizedBlob })
      )
    ).rejects.toThrow("exceeds the permitted size");

    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("cleans up a reservation when Storage upload fails", async () => {
    configureStorageUpload({
      error: { message: "Storage unavailable" },
    });

    await expect(
      uploadParticipantDocument(makeInput())
    ).rejects.toThrow("Storage upload failed: Storage unavailable");

    expect(mocks.cleanup).toHaveBeenCalledWith({
      documentId: DOCUMENT_ID,
    });

    expect(mocks.finalize).not.toHaveBeenCalled();
  });

  it("does not delete an upload when finalization status cannot be confirmed", async () => {
    mocks.finalize.mockRejectedValue(
      new Error("Connection lost")
    );

    mocks.getStatus.mockRejectedValue(
      new Error("Status request failed")
    );

    await expect(
      uploadParticipantDocument(makeInput())
    ).rejects.toThrow("reservation has been preserved");

    expect(mocks.cleanup).not.toHaveBeenCalled();
  });

  it("accepts an upload already finalized despite a lost response", async () => {
    mocks.finalize.mockRejectedValue(
      new Error("Connection lost")
    );

    mocks.getStatus.mockResolvedValue({
      uploadStatus: "READY",
      isCurrent: true,
      replacedAt: null,
    });

    const result = await uploadParticipantDocument(makeInput());

    expect(result.documentId).toBe(DOCUMENT_ID);
    expect(mocks.getStatus).toHaveBeenCalledTimes(1);
    expect(mocks.cleanup).not.toHaveBeenCalled();
  });

  it("retries finalization when the reservation remains pending", async () => {
    mocks.finalize
      .mockRejectedValueOnce(new Error("Temporary connection error"))
      .mockResolvedValueOnce({ success: true });

    mocks.getStatus.mockResolvedValueOnce({
      uploadStatus: "PENDING",
      isCurrent: false,
      replacedAt: null,
    });

    const result = await uploadParticipantDocument(makeInput());

    expect(result.documentId).toBe(DOCUMENT_ID);
    expect(mocks.finalize).toHaveBeenCalledTimes(2);
    expect(mocks.cleanup).not.toHaveBeenCalled();
  });

  it("cleans up after repeated finalization failure is confirmed", async () => {
    mocks.finalize.mockRejectedValue(
      new Error("Finalization rejected")
    );

    mocks.getStatus
      .mockResolvedValueOnce({
        uploadStatus: "PENDING",
        isCurrent: false,
        replacedAt: null,
      })
      .mockResolvedValueOnce({
        uploadStatus: "PENDING",
        isCurrent: false,
        replacedAt: null,
      });

    await expect(
      uploadParticipantDocument(makeInput())
    ).rejects.toThrow("failed upload was cleaned up");

    expect(mocks.finalize).toHaveBeenCalledTimes(2);
    expect(mocks.cleanup).toHaveBeenCalledWith({
      documentId: DOCUMENT_ID,
    });
  });
});
