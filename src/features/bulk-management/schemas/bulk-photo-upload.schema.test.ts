import { describe, expect, it } from "vitest";

import {
  bulkPhotoAssignmentSchema,
  prepareBulkPhotoJobSchema,
  reserveBulkPhotoItemSchema,
  bulkPhotoReservationSchema,
} from "./bulk-photo-upload.schema";

const uuid = (value: number) =>
  `00000000-0000-4000-8000-${String(value).padStart(12, "0")}`;

const assignment = {
  photoId: uuid(1),
  participantId: uuid(2),
  originalFilename: "NPC-2027-ON-000001.jpg",
  matchMethod: "REGISTRATION_ID" as const,
  expectedCurrentDocumentId: null,
  replaceExistingPhoto: false,
};

const job = {
  requestId: uuid(3),
  stateId: uuid(4),
  editionId: uuid(5),
  importJobId: null,
  uploadMethod: "MULTIPLE_FILES" as const,
  items: [assignment],
};

const reservation = {
  itemId: uuid(6),
  fileSize: 500000,
  fileHash: "a".repeat(64),
};

describe("Bulk photograph assignment security", () => {
  it("accepts a valid photograph assignment", () => {
    expect(
      bulkPhotoAssignmentSchema.safeParse(
        assignment
      ).success
    ).toBe(true);
  });

  it("rejects invalid participant identifiers", () => {
    expect(
      bulkPhotoAssignmentSchema.safeParse({
        ...assignment,
        participantId: "invalid-id",
      }).success
    ).toBe(false);
  });

  it.each([
    "../passport.jpg",
    "folder/passport.jpg",
    "folder\\passport.jpg",
    "C:\\passport.jpg",
    "",
  ])("rejects unsafe filename: %s", (filename) => {
    expect(
      bulkPhotoAssignmentSchema.safeParse({
        ...assignment,
        originalFilename: filename,
      }).success
    ).toBe(false);
  });

  it("rejects replacement without consent", () => {
    expect(
      bulkPhotoAssignmentSchema.safeParse({
        ...assignment,
        expectedCurrentDocumentId: uuid(7),
        replaceExistingPhoto: false,
      }).success
    ).toBe(false);
  });

  it("accepts explicitly authorized replacement", () => {
    expect(
      bulkPhotoAssignmentSchema.safeParse({
        ...assignment,
        expectedCurrentDocumentId: uuid(7),
        replaceExistingPhoto: true,
      }).success
    ).toBe(true);
  });

  it("rejects unexpected properties", () => {
    expect(
      bulkPhotoAssignmentSchema.safeParse({
        ...assignment,
        bypassAuthorization: true,
      }).success
    ).toBe(false);
  });
});

describe("Bulk photograph job validation", () => {
  it("accepts a valid upload job", () => {
    expect(
      prepareBulkPhotoJobSchema.safeParse(job)
        .success
    ).toBe(true);
  });

  it.each([
    "MULTIPLE_FILES",
    "FOLDER",
    "ZIP",
  ])("supports %s uploads", (uploadMethod) => {
    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        uploadMethod,
      }).success
    ).toBe(true);
  });

  it("rejects empty jobs", () => {
    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        items: [],
      }).success
    ).toBe(false);
  });

  it("rejects duplicate participant assignments", () => {
    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        items: [
          assignment,
          {
            ...assignment,
            photoId: uuid(8),
          },
        ],
      }).success
    ).toBe(false);
  });

  it("rejects duplicate photograph identifiers", () => {
    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        items: [
          assignment,
          {
            ...assignment,
            participantId: uuid(9),
          },
        ],
      }).success
    ).toBe(false);
  });

  it("accepts exactly 500 unique assignments", () => {
    const items = Array.from(
      { length: 500 },
      (_, index) => ({
        ...assignment,
        photoId: uuid(index + 1000),
        participantId: uuid(index + 2000),
        originalFilename: `photo-${index}.jpg`,
      })
    );

    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        items,
      }).success
    ).toBe(true);
  });

  it("rejects more than 500 photographs", () => {
    const items = Array.from(
      { length: 501 },
      (_, index) => ({
        ...assignment,
        photoId: uuid(index + 1000),
        participantId: uuid(index + 2000),
      })
    );

    expect(
      prepareBulkPhotoJobSchema.safeParse({
        ...job,
        items,
      }).success
    ).toBe(false);
  });
});

describe("Secure photograph reservations", () => {
  it("accepts a valid reservation", () => {
    expect(
      reserveBulkPhotoItemSchema.safeParse(
        reservation
      ).success
    ).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    1048577,
  ])("rejects invalid file size: %s", (fileSize) => {
    expect(
      reserveBulkPhotoItemSchema.safeParse({
        ...reservation,
        fileSize,
      }).success
    ).toBe(false);
  });

  it("accepts the maximum permitted file size", () => {
    expect(
      reserveBulkPhotoItemSchema.safeParse({
        ...reservation,
        fileSize: 1048576,
      }).success
    ).toBe(true);
  });

  it.each([
    "",
    "invalid-hash",
    "a".repeat(63),
    "a".repeat(65),
    "g".repeat(64),
  ])("rejects malformed SHA-256 hashes", (fileHash) => {
    expect(
      reserveBulkPhotoItemSchema.safeParse({
        ...reservation,
        fileHash,
      }).success
    ).toBe(false);
  });

  it("accepts the private photograph bucket", () => {
    expect(
      bulkPhotoReservationSchema.safeParse({
        documentId: uuid(10),
        bucketId: "participant-photos",
        objectPath: "test/passport.jpg",
      }).success
    ).toBe(true);
  });

  it("rejects an unexpected storage bucket", () => {
    expect(
      bulkPhotoReservationSchema.safeParse({
        documentId: uuid(10),
        bucketId: "public-uploads",
        objectPath: "test/passport.jpg",
      }).success
    ).toBe(false);
  });
});