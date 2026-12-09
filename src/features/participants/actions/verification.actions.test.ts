import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  authorizeVerification: vi.fn(),
  throwDatabaseError: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/features/authorization/services/authorization.service", () => ({
  authorizeVerification: mocks.authorizeVerification,
}));

vi.mock("@/lib/database/database-error", () => ({
  throwDatabaseError: mocks.throwDatabaseError,
}));

import { reviewParticipantVerificationAction } from "./verification.actions";

const participantId = "550e8400-e29b-41d4-a716-446655440000";
const stateId = "650e8400-e29b-41d4-a716-446655440000";
const historyId = "750e8400-e29b-41d4-a716-446655440000";
const adminId = "850e8400-e29b-41d4-a716-446655440000";

const rpcResult = {
  history_id: historyId,
  participant_id: participantId,
  previous_status: "PENDING" as const,
  verification_status: "VERIFIED" as const,
  verified_at: "2026-12-09T10:00:00.000Z",
  verified_by: adminId,
};

describe("reviewParticipantVerificationAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.createClient.mockResolvedValue({
      from: mocks.from,
      rpc: mocks.rpc,
    });

    mocks.from.mockReturnValue({ select: mocks.select });
    mocks.select.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockReturnValue({ maybeSingle: mocks.maybeSingle });

    mocks.maybeSingle.mockResolvedValue({
      data: { state_id: stateId },
      error: null,
    });

    mocks.authorizeVerification.mockResolvedValue(undefined);

    mocks.rpc.mockResolvedValue({
      data: [rpcResult],
      error: null,
    });

    mocks.throwDatabaseError.mockImplementation((error: { message?: string }) => {
      throw new Error(error.message ?? "Database operation failed.");
    });
  });

  it("authorizes and records a VERIFIED decision without remarks", async () => {
    const result = await reviewParticipantVerificationAction({
      participantId,
      decision: "VERIFIED",
    });

    expect(mocks.from).toHaveBeenCalledWith("participants");
    expect(mocks.select).toHaveBeenCalledWith("state_id");
    expect(mocks.eq).toHaveBeenCalledWith("id", participantId);
    expect(mocks.authorizeVerification).toHaveBeenCalledWith(
      stateId,
      "VERIFIED",
    );
    expect(mocks.rpc).toHaveBeenCalledWith(
      "review_participant_verification",
      {
        p_participant_id: participantId,
        p_decision: "VERIFIED",
        p_review_remarks: undefined,
      },
    );

    expect(result).toEqual({
      success: true,
      historyId,
      participantId,
      previousStatus: "PENDING",
      verificationStatus: "VERIFIED",
      verifiedAt: rpcResult.verified_at,
      verifiedBy: adminId,
    });
  });

  it.each([
    ["REJECTED", "Insufficient documentation."],
    ["CORRECTION_REQUIRED", "Please correct the participant details."],
  ] as const)(
    "authorizes and submits a %s decision with remarks",
    async (decision, reviewRemarks) => {
      await reviewParticipantVerificationAction({
        participantId,
        decision,
        reviewRemarks,
      });

      expect(mocks.authorizeVerification).toHaveBeenCalledWith(
        stateId,
        decision,
      );

      expect(mocks.rpc).toHaveBeenCalledWith(
        "review_participant_verification",
        {
          p_participant_id: participantId,
          p_decision: decision,
          p_review_remarks: reviewRemarks,
        },
      );
    },
  );

  it("does not call the RPC when authorization fails", async () => {
    mocks.authorizeVerification.mockRejectedValue(
      new Error("Not authorized."),
    );

    await expect(
      reviewParticipantVerificationAction({
        participantId,
        decision: "VERIFIED",
      }),
    ).rejects.toThrow("Not authorized.");

    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects a participant that cannot be found through RLS", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      reviewParticipantVerificationAction({
        participantId,
        decision: "VERIFIED",
      }),
    ).rejects.toThrow("Participant was not found or is unavailable.");

    expect(mocks.authorizeVerification).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps participant lookup errors", async () => {
    const databaseError = { message: "Lookup failed." };

    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: databaseError,
    });

    await expect(
      reviewParticipantVerificationAction({
        participantId,
        decision: "VERIFIED",
      }),
    ).rejects.toThrow("Lookup failed.");

    expect(mocks.throwDatabaseError).toHaveBeenCalledWith(databaseError);
    expect(mocks.authorizeVerification).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps RPC errors", async () => {
    const databaseError = { message: "Review failed." };
    mocks.rpc.mockResolvedValue({
      data: null,
      error: databaseError,
    });

    await expect(
      reviewParticipantVerificationAction({
        participantId,
        decision: "VERIFIED",
      }),
    ).rejects.toThrow("Review failed.");

    expect(mocks.throwDatabaseError).toHaveBeenCalledWith(databaseError);
  });

  it("rejects an empty RPC result", async () => {
    mocks.rpc.mockResolvedValue({
      data: [],
      error: null,
    });

    await expect(
      reviewParticipantVerificationAction({
        participantId,
        decision: "VERIFIED",
      }),
    ).rejects.toThrow("The verification review could not be completed.");
  });

  it("rejects invalid input before creating the Supabase client", async () => {
    await expect(
      reviewParticipantVerificationAction({
        participantId: "invalid",
        decision: "VERIFIED",
      }),
    ).rejects.toThrow();

    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
