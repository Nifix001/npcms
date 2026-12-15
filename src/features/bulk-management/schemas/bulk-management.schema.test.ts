
import { describe, expect, it } from "vitest";

import {
  jobIdSchema,
  createImportJobSchema,
  createPhotoUploadJobSchema,
  bulkJobFiltersSchema,
  importJobProgressSchema,
  photoUploadJobProgressSchema,
} from "./bulk-management.schema";

const EDITION_ID =
  "00000000-0000-4000-8000-000000000001";

const STATE_ID =
  "00000000-0000-4000-8000-000000000002";

const JOB_ID =
  "00000000-0000-4000-8000-000000000003";

const validImport = {
  editionId: EDITION_ID,
  stateId: STATE_ID,
  fileName: "participants.xlsx",
};

const validPhotoJob = {
  editionId: EDITION_ID,
  stateId: STATE_ID,
  uploadMethod: "MULTIPLE_FILES",
};

describe("Job identifier validation", () => {
  it("accepts a valid UUID", () => {
    expect(jobIdSchema.parse(JOB_ID)).toBe(JOB_ID);
  });

  it.each([
    "",
    "invalid",
    "123",
    "../job",
    null,
    undefined,
  ])("rejects invalid identifier %s", (value) => {
    expect(
      jobIdSchema.safeParse(value).success
    ).toBe(false);
  });
});

describe("Import job validation", () => {
  it.each([
    "participants.xlsx",
    "participants.csv",
    "PARTICIPANTS.XLSX",
    "participants.CSV",
    "school registration.xlsx",
  ])("accepts supported filename %s", (fileName) => {
    expect(
      createImportJobSchema.safeParse({
        ...validImport,
        fileName,
      }).success
    ).toBe(true);
  });

  it("trims surrounding filename whitespace", () => {
    const result = createImportJobSchema.parse({
      ...validImport,
      fileName: " participants.xlsx ",
    });

    expect(result.fileName).toBe("participants.xlsx");
  });

  it.each([
    "",
    " ",
    "participants.pdf",
    "participants.xls",
    "participants.exe",
    "participants.xlsx.exe",
    "../participants.xlsx",
    "folder/participants.xlsx",
    "folder\\participants.xlsx",
    "participants\n.xlsx",
    "participants\u0000.xlsx",
    `${"a".repeat(256)}.xlsx`,
  ])("rejects unsafe filename %s", (fileName) => {
    expect(
      createImportJobSchema.safeParse({
        ...validImport,
        fileName,
      }).success
    ).toBe(false);
  });

  it.each(["editionId", "stateId"] as const)(
    "rejects invalid %s",
    (field) => {
      expect(
        createImportJobSchema.safeParse({
          ...validImport,
          [field]: "invalid",
        }).success
      ).toBe(false);
    }
  );
});

describe("Photo upload job validation", () => {
  it.each([
    "MULTIPLE_FILES",
    "FOLDER",
    "ZIP",
  ])("accepts upload method %s", (uploadMethod) => {
    expect(
      createPhotoUploadJobSchema.safeParse({
        ...validPhotoJob,
        uploadMethod,
      }).success
    ).toBe(true);
  });

  it.each([
    "",
    "BULK",
    "UNKNOWN",
    "zip",
    null,
  ])("rejects unsupported method %s", (uploadMethod) => {
    expect(
      createPhotoUploadJobSchema.safeParse({
        ...validPhotoJob,
        uploadMethod,
      }).success
    ).toBe(false);
  });

  it("accepts an optional import job reference", () => {
    expect(
      createPhotoUploadJobSchema.safeParse({
        ...validPhotoJob,
        importJobId: JOB_ID,
      }).success
    ).toBe(true);
  });

  it("accepts a null import job reference", () => {
    expect(
      createPhotoUploadJobSchema.safeParse({
        ...validPhotoJob,
        importJobId: null,
      }).success
    ).toBe(true);
  });

  it("rejects an invalid import job reference", () => {
    expect(
      createPhotoUploadJobSchema.safeParse({
        ...validPhotoJob,
        importJobId: "invalid",
      }).success
    ).toBe(false);
  });

  it.each(["editionId", "stateId"] as const)(
    "rejects invalid %s",
    (field) => {
      expect(
        createPhotoUploadJobSchema.safeParse({
          ...validPhotoJob,
          [field]: "invalid",
        }).success
      ).toBe(false);
    }
  );
});

describe("Bulk job filter validation", () => {
  it("provides default pagination", () => {
    expect(bulkJobFiltersSchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("accepts valid filters", () => {
    const filters = {
      stateId: STATE_ID,
      editionId: EDITION_ID,
      status: "COMPLETED",
      page: 2,
      pageSize: 50,
    };

    expect(
      bulkJobFiltersSchema.parse(filters)
    ).toEqual(filters);
  });

  it.each([
    { page: 0 },
    { page: -1 },
    { page: 1.5 },
    { page: 100001 },
    { page: "1" },
    { pageSize: 0 },
    { pageSize: 101 },
    { pageSize: 1.5 },
    { status: "UNKNOWN" },
    { stateId: "invalid" },
    { editionId: "invalid" },
  ])("rejects invalid filters %j", (filters) => {
    expect(
      bulkJobFiltersSchema.safeParse(filters).success
    ).toBe(false);
  });
});

const progressBase = {
  jobId: JOB_ID,
  status: "PROCESSING",
  createdAt: "2026-12-14T10:00:00.000Z",
  startedAt: "2026-12-14T10:01:00.000Z",
  completedAt: null,
};

const importProgress = {
  ...progressBase,
  totalRows: 100,
  counts: {
    recordedRows: 100,
    pendingRows: 10,
    validRows: 10,
    invalidRows: 5,
    duplicateRows: 5,
    importedRows: 60,
    failedRows: 5,
    skippedRows: 5,
  },
};

const photoProgress = {
  ...progressBase,
  totalFiles: 100,
  counts: {
    recordedFiles: 100,
    pendingFiles: 10,
    matchedFiles: 10,
    unmatchedFiles: 5,
    invalidFiles: 5,
    uploadingFiles: 5,
    uploadedFiles: 55,
    failedFiles: 5,
    skippedFiles: 5,
  },
};

describe("Import job progress validation", () => {
  it("accepts a valid progress response", () => {
    expect(
      importJobProgressSchema.safeParse(
        importProgress
      ).success
    ).toBe(true);
  });

  it.each([-1, 1.5, NaN, Infinity])(
    "rejects invalid row count %s",
    (importedRows) => {
      expect(
        importJobProgressSchema.safeParse({
          ...importProgress,
          counts: {
            ...importProgress.counts,
            importedRows,
          },
        }).success
      ).toBe(false);
    }
  );

  it("rejects a negative total", () => {
    expect(
      importJobProgressSchema.safeParse({
        ...importProgress,
        totalRows: -1,
      }).success
    ).toBe(false);
  });

  it("rejects missing counts", () => {
    expect(
      importJobProgressSchema.safeParse({
        ...importProgress,
        counts: {},
      }).success
    ).toBe(false);
  });
});

describe("Photo job progress validation", () => {
  it("accepts a valid progress response", () => {
    expect(
      photoUploadJobProgressSchema.safeParse(
        photoProgress
      ).success
    ).toBe(true);
  });

  it.each([-1, 1.5, NaN, Infinity])(
    "rejects invalid file count %s",
    (uploadedFiles) => {
      expect(
        photoUploadJobProgressSchema.safeParse({
          ...photoProgress,
          counts: {
            ...photoProgress.counts,
            uploadedFiles,
          },
        }).success
      ).toBe(false);
    }
  );

  it("rejects a negative total", () => {
    expect(
      photoUploadJobProgressSchema.safeParse({
        ...photoProgress,
        totalFiles: -1,
      }).success
    ).toBe(false);
  });

  it("rejects missing counts", () => {
    expect(
      photoUploadJobProgressSchema.safeParse({
        ...photoProgress,
        counts: {},
      }).success
    ).toBe(false);
  });
});
