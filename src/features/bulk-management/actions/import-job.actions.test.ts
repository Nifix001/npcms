
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  createImportJob: vi.fn(),
  listImportJobs: vi.fn(),
  getImportJob: vi.fn(),
  getImportJobProgress: vi.fn(),
  cancelImportJob: vi.fn(),
  handleBulkActionError: vi.fn(),
}));

vi.mock("../services/import-job.service", () => ({
  createImportJob: mocks.createImportJob,
  listImportJobs: mocks.listImportJobs,
  getImportJob: mocks.getImportJob,
  getImportJobProgress: mocks.getImportJobProgress,
  cancelImportJob: mocks.cancelImportJob,
}));

vi.mock("../utils/bulk-management-error", () => ({
  handleBulkActionError: mocks.handleBulkActionError,
}));

import {
  createImportJobAction,
  listImportJobsAction,
  getImportJobAction,
  getImportJobProgressAction,
  cancelImportJobAction,
} from "./import-job.actions";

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
  fileName: "participants.xlsx",
};

const job = {
  id: JOB_ID,
  edition_id: EDITION_ID,
  state_id: STATE_ID,
  file_name: input.fileName,
  file_path: null,
  status: "DRAFT",
  total_rows: 0,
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
  totalRows: 0,
  counts: {
    recordedRows: 0,
    pendingRows: 0,
    validRows: 0,
    invalidRows: 0,
    duplicateRows: 0,
    importedRows: 0,
    failedRows: 0,
    skippedRows: 0,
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

describe("Import job server actions", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.createImportJob.mockResolvedValue(job);

    mocks.listImportJobs.mockResolvedValue({
      data: [job],
      total: 1,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });

    mocks.getImportJob.mockResolvedValue(job);
    mocks.getImportJobProgress.mockResolvedValue(progress);

    mocks.cancelImportJob.mockResolvedValue({
      ...job,
      status: "CANCELLED",
      completed_at: "2026-12-14T10:05:00.000Z",
    });

    mocks.handleBulkActionError.mockReturnValue(
      forbiddenResult
    );
  });

  it("creates an import job through the service", async () => {
    expect(
      await createImportJobAction(input)
    ).toEqual({
      success: true,
      data: job,
    });

    expect(
      mocks.createImportJob
    ).toHaveBeenCalledExactlyOnceWith(input);
  });

  it("lists jobs using supplied filters", async () => {
    const filters = {
      stateId: STATE_ID,
      page: 1,
      pageSize: 20,
    };

    const result = await listImportJobsAction(filters);

    expect(
      mocks.listImportJobs
    ).toHaveBeenCalledExactlyOnceWith(filters);

    expect(result.success).toBe(true);
  });

  it("provides default list filters", async () => {
    await listImportJobsAction();

    expect(
      mocks.listImportJobs
    ).toHaveBeenCalledExactlyOnceWith({});
  });

  it("retrieves a job", async () => {
    expect(
      await getImportJobAction(JOB_ID)
    ).toEqual({
      success: true,
      data: job,
    });

    expect(
      mocks.getImportJob
    ).toHaveBeenCalledExactlyOnceWith(JOB_ID);
  });

  it("retrieves job progress", async () => {
    expect(
      await getImportJobProgressAction(JOB_ID)
    ).toEqual({
      success: true,
      data: progress,
    });

    expect(
      mocks.getImportJobProgress
    ).toHaveBeenCalledExactlyOnceWith(JOB_ID);
  });

  it("cancels an eligible job", async () => {
    const result = await cancelImportJobAction(JOB_ID);

    expect(
      mocks.cancelImportJob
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
      mocks.createImportJob,
      () => createImportJobAction(input),
    ],
    [
      "listing",
      mocks.listImportJobs,
      () => listImportJobsAction({ stateId: STATE_ID }),
    ],
    [
      "retrieval",
      mocks.getImportJob,
      () => getImportJobAction(JOB_ID),
    ],
    [
      "progress retrieval",
      mocks.getImportJobProgress,
      () => getImportJobProgressAction(JOB_ID),
    ],
    [
      "cancellation",
      mocks.cancelImportJob,
      () => cancelImportJobAction(JOB_ID),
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

  it("returns a validation failure from the error handler", async () => {
    const error = new Error("Invalid input");

    mocks.createImportJob.mockRejectedValueOnce(error);

    mocks.handleBulkActionError.mockReturnValueOnce({
      success: false,
      error: "Invalid state identifier.",
      code: "VALIDATION_ERROR",
    });

    expect(
      await createImportJobAction({
        ...input,
        stateId: "invalid",
      })
    ).toEqual({
      success: false,
      error: "Invalid state identifier.",
      code: "VALIDATION_ERROR",
    });
  });

  it("returns a conflict for a non-cancellable job", async () => {
    mocks.cancelImportJob.mockRejectedValueOnce(
      new Error("Job is processing")
    );

    mocks.handleBulkActionError.mockReturnValueOnce({
      success: false,
      error: "Import job cannot be cancelled.",
      code: "CONFLICT",
    });

    expect(
      await cancelImportJobAction(JOB_ID)
    ).toEqual({
      success: false,
      error: "Import job cannot be cancelled.",
      code: "CONFLICT",
    });
  });
});
