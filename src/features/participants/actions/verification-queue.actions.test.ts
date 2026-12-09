import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireAdmin: vi.fn(),
  requireStateAccess: vi.fn(),
  throwDatabaseError: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/features/auth/services/auth.service", () => ({
  requireAdmin: mocks.requireAdmin,
  requireStateAccess: mocks.requireStateAccess,
}));

vi.mock("@/lib/database/database-error", () => ({
  throwDatabaseError: mocks.throwDatabaseError,
}));

import { getVerificationQueueSummaryAction } from "./verification-queue.actions";

const editionId = "550e8400-e29b-41d4-a716-446655440000";
const stateId = "650e8400-e29b-41d4-a716-446655440000";
const otherStateId = "750e8400-e29b-41d4-a716-446655440000";

const counts = [12, 20, 3, 2];

function createQuery(result: {
  count: number | null;
  error: { message: string } | null;
}) {
  const query: Record<string, unknown> = {};

  query.select = vi.fn(() => query);
  query.eq = vi.fn(() => query);
  query.is = vi.fn(() => query);
  query.then = (
    resolve: (value: typeof result) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);

  return query;
}

describe("getVerificationQueueSummaryAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.requireAdmin.mockResolvedValue({
      id: "850e8400-e29b-41d4-a716-446655440000",
      role: "STATE_ADMIN",
      stateUuid: stateId,
    });

    mocks.requireStateAccess.mockResolvedValue(undefined);

    mocks.createClient.mockResolvedValue({
      from: mocks.from,
    });

    let queryIndex = 0;

    mocks.from.mockImplementation(() => {
      const count = counts[queryIndex++ % counts.length];

      return createQuery({
        count,
        error: null,
      });
    });

    mocks.throwDatabaseError.mockImplementation(
      (error: { message: string }) => {
        throw new Error(error.message);
      },
    );
  });

  it("returns summary counts for the assigned state administrator", async () => {
    const result = await getVerificationQueueSummaryAction({
      editionId,
      stateId,
    });

    expect(result).toEqual({
      pending: 12,
      verified: 20,
      correctionRequired: 3,
      rejected: 2,
    });

    expect(mocks.requireAdmin).toHaveBeenCalledOnce();
    expect(mocks.requireStateAccess).not.toHaveBeenCalled();
    expect(mocks.from).toHaveBeenCalledTimes(4);
  });

  it("rejects a state administrator requesting nationwide counts", async () => {
    await expect(
      getVerificationQueueSummaryAction({
        editionId,
        stateId: "all",
      }),
    ).rejects.toThrow("Access denied.");

    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("rejects a state administrator requesting another state", async () => {
    await expect(
      getVerificationQueueSummaryAction({
        editionId,
        stateId: otherStateId,
      }),
    ).rejects.toThrow("Access denied.");

    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("rejects a state administrator without an assigned state", async () => {
    mocks.requireAdmin.mockResolvedValue({
      id: "850e8400-e29b-41d4-a716-446655440000",
      role: "STATE_ADMIN",
      stateUuid: null,
    });

    await expect(
      getVerificationQueueSummaryAction({
        editionId,
        stateId,
      }),
    ).rejects.toThrow("Access denied.");

    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it.each(["SUPER_ADMIN", "NATIONAL_ADMIN"] as const)(
    "allows %s to request nationwide counts",
    async (role) => {
      mocks.requireAdmin.mockResolvedValue({
        id: "850e8400-e29b-41d4-a716-446655440000",
        role,
        stateUuid: null,
      });

      const result = await getVerificationQueueSummaryAction({
        editionId,
        stateId: "all",
      });

      expect(result.pending).toBe(12);
      expect(mocks.requireStateAccess).not.toHaveBeenCalled();
      expect(mocks.from).toHaveBeenCalledTimes(4);
    },
  );

  it("requires state access when a nationwide administrator selects a state", async () => {
    mocks.requireAdmin.mockResolvedValue({
      id: "850e8400-e29b-41d4-a716-446655440000",
      role: "SUPER_ADMIN",
      stateUuid: null,
    });

    await getVerificationQueueSummaryAction({
      editionId,
      stateId,
    });

    expect(mocks.requireStateAccess).toHaveBeenCalledWith(stateId);
  });

  it("rejects invalid input before creating the Supabase client", async () => {
    await expect(
      getVerificationQueueSummaryAction({
        editionId: "invalid",
        stateId,
      }),
    ).rejects.toThrow();

    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("maps database errors", async () => {
    const databaseError = { message: "Count query failed." };

    mocks.from.mockImplementation(() =>
      createQuery({
        count: null,
        error: databaseError,
      }),
    );

    await expect(
      getVerificationQueueSummaryAction({
        editionId,
        stateId,
      }),
    ).rejects.toThrow("Count query failed.");

    expect(mocks.throwDatabaseError).toHaveBeenCalledWith(databaseError);
  });
});
