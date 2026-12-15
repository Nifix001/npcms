
import { describe, expect, it } from "vitest";

import {
  isTerminalJob,
  isCancellableJob,
  isActiveJob,
  calculatePercentage,
  calculateImportProgress,
  calculateImportSuccessRate,
  calculatePhotoUploadProgress,
  calculatePhotoUploadSuccessRate,
} from "./job-progress";

import type {
  ImportJobProgress,
  PhotoUploadJobProgress,
} from "../types/bulk-management.types";

const statusCases = [
  ["DRAFT", false, true, false],
  ["VALIDATING", false, true, true],
  ["READY", false, true, false],
  ["PROCESSING", false, false, true],
  ["COMPLETED", true, false, false],
  ["PARTIALLY_COMPLETED", true, false, false],
  ["FAILED", true, false, false],
  ["CANCELLED", true, false, false],
] as const;

describe("Bulk job status classification", () => {
  it.each(statusCases)(
    "classifies %s correctly",
    (status, terminal, cancellable, active) => {
      expect(isTerminalJob(status)).toBe(terminal);
      expect(isCancellableJob(status)).toBe(cancellable);
      expect(isActiveJob(status)).toBe(active);
    }
  );
});

describe("Percentage calculation", () => {
  it.each([
    [0, 100, 0],
    [25, 100, 25],
    [50, 100, 50],
    [100, 100, 100],
    [1, 3, 33],
    [2, 3, 67],
    [150, 100, 100],
    [-10, 100, 0],
    [0, 0, 0],
    [10, 0, 0],
    [10, -1, 0],
    [NaN, 100, 0],
    [Infinity, 100, 0],
    [10, Infinity, 0],
  ])(
    "calculates %s of %s as %s percent",
    (completed, total, expected) => {
      expect(
        calculatePercentage(completed, total)
      ).toBe(expected);
    }
  );
});

const progressBase = {
  jobId: "00000000-0000-4000-8000-000000000001",
  status: "PROCESSING" as const,
  createdAt: "2026-12-14T10:00:00.000Z",
  startedAt: "2026-12-14T10:01:00.000Z",
  completedAt: null,
};

const importProgress: ImportJobProgress = {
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

const photoProgress: PhotoUploadJobProgress = {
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

describe("Import job progress", () => {
  it("counts all processed rows", () => {
    expect(
      calculateImportProgress(importProgress)
    ).toBe(80);
  });

  it("counts only imported rows as successful", () => {
    expect(
      calculateImportSuccessRate(importProgress)
    ).toBe(60);
  });

  it("handles an empty import job", () => {
    const empty = {
      ...importProgress,
      totalRows: 0,
    };

    expect(calculateImportProgress(empty)).toBe(0);
    expect(calculateImportSuccessRate(empty)).toBe(0);
  });

  it("distinguishes completion from success", () => {
    const completed: ImportJobProgress = {
      ...importProgress,
      status: "PARTIALLY_COMPLETED",
      counts: {
        recordedRows: 100,
        pendingRows: 0,
        validRows: 0,
        invalidRows: 10,
        duplicateRows: 5,
        importedRows: 80,
        failedRows: 5,
        skippedRows: 0,
      },
    };

    expect(
      calculateImportProgress(completed)
    ).toBe(100);

    expect(
      calculateImportSuccessRate(completed)
    ).toBe(80);
  });
});

describe("Photo upload job progress", () => {
  it("counts all processed files", () => {
    expect(
      calculatePhotoUploadProgress(photoProgress)
    ).toBe(70);
  });

  it("counts only uploaded files as successful", () => {
    expect(
      calculatePhotoUploadSuccessRate(photoProgress)
    ).toBe(55);
  });

  it("handles an empty photo upload job", () => {
    const empty = {
      ...photoProgress,
      totalFiles: 0,
    };

    expect(
      calculatePhotoUploadProgress(empty)
    ).toBe(0);

    expect(
      calculatePhotoUploadSuccessRate(empty)
    ).toBe(0);
  });

  it("distinguishes completion from success", () => {
    const completed: PhotoUploadJobProgress = {
      ...photoProgress,
      status: "PARTIALLY_COMPLETED",
      counts: {
        recordedFiles: 100,
        pendingFiles: 0,
        matchedFiles: 0,
        unmatchedFiles: 0,
        invalidFiles: 5,
        uploadingFiles: 0,
        uploadedFiles: 90,
        failedFiles: 5,
        skippedFiles: 0,
      },
    };

    expect(
      calculatePhotoUploadProgress(completed)
    ).toBe(100);

    expect(
      calculatePhotoUploadSuccessRate(completed)
    ).toBe(90);
  });
});
