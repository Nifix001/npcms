
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  createPhotoUploadJob: vi.fn(),
  listPhotoUploadJobs: vi.fn(),
  getPhotoUploadJob: vi.fn(),
  getPhotoUploadJobProgress: vi.fn(),
  cancelPhotoUploadJob: vi.fn(),
  handleBulkActionError: vi.fn(),
}));

vi.mock("../services/photo-upload-job.service", () => ({
  createPhotoUploadJob: mocks.createPhotoUploadJob,
  listPhotoUploadJobs: mocks.listPhotoUploadJobs,
  getPhotoUploadJob: mocks.getPhotoUploadJob,
  getPhotoUploadJobProgress: mocks.getPhotoUploadJobProgress,
  cancelPhotoUploadJob: mocks.cancelPhotoUploadJob,
}));

vi.mock("../utils/bulk-management-error", () => ({
  handleBulkActionError: mocks.handleBulkActionError,
}));

import {
  createPhotoUploadJobAction,
  listPhotoUploadJobsAction,
  getPhotoUploadJobAction,
  getPhotoUploadJobProgressAction,
  cancelPhotoUploadJobAction,
} from "./photo-upload-job.actions";

const JOB_ID =
  "00000000-0000-4000-8000-000000000001";

const STATE_ID =
  "00000000-0000-4000-8000-000000000002";

const EDITION_ID =
  "00000000-0000-4000-8000-000000000003";

const ADMIN_ID =
  "00000000-0000-4000-8000-000000000004";

const input = {
  editionId: EDITION_ID,
  stateId: STATE_ID,
  uploadMethod: "MULTIPLE_FILES",
};

const job = {
  id: JOB_ID,
  edition_id: EDITION_ID,
  state_id: STATE_ID,
  import_job_id: null,
  upload_method: "MULTIPLE_FILES",
  status: "DRAFT",
  total_files: 0,
  created_by: ADMIN_ID,
  created_at: "2026-12-14T10:00:00.000Z",
  updated_at: "2026-12-14T10:00:00.000Z",
  started_at: null,
  completed_at: null,
  error_message: null,
};

const progress = {
  jobId: JOB_ID,
  status: "DRAFT",
  totalFiles: 0,
  counts: {
    recordedFiles: 0,
    pendingFiles: 0,
    matchedFiles: 0,
    unmatchedFiles: 0,
    invalidFiles: 0,
    uploadingFiles: 0,
    uploadedFiles: 0,
    failedFiles: 0,
    skippedFiles: 0,
  },
  createdAt: job.created_at,
  startedAt: null,
  completedAt: null,
};

const forbiddenResult = {
  success: false,
  error: "You are not authorized to perform this operation.",
  code: "FORBIDDEN",
};

describe("Photo upload job server actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.createPhotoUploadJob.mockResolvedValue(job);

    mocks.listPhotoUploadJobs.mockResolvedValue({
      data: [job],
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });

    mocks.getPhotoUploadJob.mockResolvedValue(job);

    mocks.getPhotoUploadJobProgress.mockResolvedValue(
      progress
    );

    mocks.cancelPhotoUploadJob.mockResolvedValue({
      ...job,
      status: "CANCELLED",
      completed_at: "2026-12-14T10:05:00.000Z",
    });

    mocks.handleBulkActionError.mockReturnValue(
      forbiddenResult
    );
  });

  it.each([
    "MULTIPLE_FILES",
    "FOLDER",
    "ZIP",
  ])("creates a %s upload job", async (uploadMethod) => {
    const request = {
      ...input,
      uploadMethod,
    };

    mocks.createPhotoUploadJob.mockResolvedValueOnce({
      ...job,
      upload_method: uploadMethod,
    });

    expect(
      await createPhotoUploadJobAction(request)
    ).toMatchObject({
      success: true,
      data: {
        upload_method: uploadMethod,
      },
    });

    expect(
      mocks.createPhotoUploadJob
    ).toHaveBeenCalledExactlyOnceWith(request);
  });

  it("lists jobs using supplied filters", async () => {
    const filters = {
      stateId: STATE_ID,
      page: 1,
      pageSize: 20,
    };

    const result = await listPhotoUploadJobsAction(filters);

    expect(
      mocks.listPhotoUploadJobs
    ).toHaveBeenCalledExactlyOnceWith(filters);

    expect(result.success).toBe(true);
  });

  it("provides default list filters", async () => {
    await listPhotoUploadJobsAction();

    expect(
      mocks.listPhotoUploadJobs
    ).toHaveBeenCalledExactlyOnceWith({});
  });

  it("retrieves a photo upload job", async () => {
    expect(
      await getPhotoUploadJobAction(JOB_ID)
    ).toEqual({
      success: true,
      data: job,
    });

    expect(
      mocks.getPhotoUploadJob
    ).toHaveBeenCalledExactlyOnceWith(JOB_ID);
  });

  it("retrieves photo upload progress", async () => {
    expect(
      await getPhotoUploadJobProgressAction(JOB_ID)
    ).toEqual({
      success: true,
      data: progress,
    });

    expect(
      mocks.getPhotoUploadJobProgress
    ).toHaveBeenCalledExactlyOnceWith(JOB_ID);
  });

  it("cancels an eligible photo upload job", async () => {
    const result = await cancelPhotoUploadJobAction(JOB_ID);

    expect(
      mocks.cancelPhotoUploadJob
    ).toHaveBeenCalledExactlyOnceWith(JOB_ID);

    expect(result).toMatchObject({
      success: true,
      data: {
        id: JOB_ID,
        status: "CANCELLED",
      },
    });
  });

  const deniedCases = [
    [
      "creation",
      mocks.createPhotoUploadJob,
      () => createPhotoUploadJobAction(input),
    ],
    [
      "listing",
      mocks.listPhotoUploadJobs,
      () => listPhotoUploadJobsAction({ stateId: STATE_ID }),
    ],
    [
      "retrieval",
      mocks.getPhotoUploadJob,
      () => getPhotoUploadJobAction(JOB_ID),
    ],
    [
      "progress retrieval",
      mocks.getPhotoUploadJobProgress,
      () => getPhotoUploadJobProgressAction(JOB_ID),
    ],
    [
      "cancellation",
      mocks.cancelPhotoUploadJob,
      () => cancelPhotoUploadJobAction(JOB_ID),
    ],
  ] as const;

  it.each(deniedCases)(
    "returns a safe error when %s is denied",
    async (_operation, service, action) => {
      const error = new Error(
        "Internal authorization details"
      );

      service.mockRejectedValueOnce(error);

      const result = await action();

      expect(result).toEqual(forbiddenResult);

      expect(
        mocks.handleBulkActionError
      ).toHaveBeenCalledExactlyOnceWith(error);

      expect(
        JSON.stringify(result)
      ).not.toContain(error.message);
    }
  );

  it("returns a validation failure for unsupported upload methods", async () => {
    mocks.createPhotoUploadJob.mockRejectedValueOnce(
      new Error("Invalid upload method")
    );

    mocks.handleBulkActionError.mockReturnValueOnce({
      success: false,
      error: "Invalid upload method.",
      code: "VALIDATION_ERROR",
    });

    expect(
      await createPhotoUploadJobAction({
        ...input,
        uploadMethod: "UNKNOWN",
      })
    ).toEqual({
      success: false,
      error: "Invalid upload method.",
      code: "VALIDATION_ERROR",
    });
  });

  it("returns a conflict for a non-cancellable job", async () => {
    mocks.cancelPhotoUploadJob.mockRejectedValueOnce(
      new Error("Job is processing")
    );

    mocks.handleBulkActionError.mockReturnValueOnce({
      success: false,
      error: "Photo upload job cannot be cancelled.",
      code: "CONFLICT",
    });

    expect(
      await cancelPhotoUploadJobAction(JOB_ID)
    ).toEqual({
      success: false,
      error: "Photo upload job cannot be cancelled.",
      code: "CONFLICT",
    });
  });
});
