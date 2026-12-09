import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireAdmin: vi.fn(),
  requireStateAccess: vi.fn(),
  throwDatabaseError: vi.fn(),
  from: vi.fn(),
  responses: {} as Record<string, unknown[]>,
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

import {
  getBiometricCaptureIndicatorsAction,
  getBiometricQueueSummaryAction,
  getParticipantBiometricDataAction,
} from "./biometric-query.actions";

const participantId = "00000000-0000-4000-8000-000000000001";
const stateId = "00000000-0000-4000-8000-000000000002";
const otherStateId = "00000000-0000-4000-8000-000000000003";
const editionId = "00000000-0000-4000-8000-000000000004";
const enrollmentId = "00000000-0000-4000-8000-000000000005";

function query(result: unknown) {
  const builder: Record<string, unknown> = {};

  for (const method of ["select", "eq", "is", "in", "order", "limit"]) {
    builder[method] = vi.fn(() => builder);
  }

  builder.maybeSingle = vi.fn(() => Promise.resolve(result));
  builder.then = (
    resolve: (value: unknown) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);

  return builder;
}

function enqueue(table: string, ...results: unknown[]) {
  mocks.responses[table] = results;
}

const participant = {
  data: {
    id: participantId,
    state_id: stateId,
    biometric_status: "PARTIALLY_ENROLLED",
  },
  error: null,
};

describe("biometric query actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.responses = {};

    mocks.requireAdmin.mockResolvedValue({
      id: "admin-id",
      role: "STATE_ADMIN",
      stateUuid: stateId,
    });

    mocks.requireStateAccess.mockResolvedValue(undefined);

    mocks.throwDatabaseError.mockImplementation(
      (error: { message: string }) => {
        throw new Error(error.message);
      },
    );

    mocks.from.mockImplementation((table: string) => {
      const result = mocks.responses[table]?.shift() ?? {
        data: [],
        error: null,
      };
      return query(result);
    });

    mocks.createClient.mockResolvedValue({ from: mocks.from });
  });

  describe("getParticipantBiometricDataAction", () => {
    it("returns participant biometric records", async () => {
      const enrollment = {
        data: { id: enrollmentId, participant_id: participantId },
        error: null,
      };
      const exemption = {
        data: { id: "exemption-id", status: "PENDING" },
        error: null,
      };
      const captures = {
        data: [{
          id: "capture-id",
          thumb_position: "LEFT",
          capture_status: "CAPTURED",
          capture_source: "SIMULATED",
          quality: 90,
          device_id: "DEMO",
          captured_at: "2026-12-09T10:00:00Z",
          captured_by: "admin-id",
          is_current: true,
        }],
        error: null,
      };

      enqueue("participants", participant);
      enqueue("participant_biometric_enrollments", enrollment);
      enqueue("participant_biometric_exemptions", exemption);
      enqueue("participant_biometric_captures", captures);

      const result = await getParticipantBiometricDataAction(participantId);

      expect(result).toEqual({
        participant: participant.data,
        enrollment: enrollment.data,
        captures: captures.data,
        exemption: exemption.data,
      });
      expect(mocks.requireStateAccess).toHaveBeenCalledWith(stateId);
    });

    it("rejects invalid participant IDs before querying", async () => {
      await expect(
        getParticipantBiometricDataAction("invalid"),
      ).rejects.toThrow();

      expect(mocks.createClient).not.toHaveBeenCalled();
    });

    it("rejects a missing participant", async () => {
      enqueue("participants", { data: null, error: null });

      await expect(
        getParticipantBiometricDataAction(participantId),
      ).rejects.toThrow("Participant not found.");

      expect(mocks.requireStateAccess).not.toHaveBeenCalled();
    });

    it("does not load biometric records when state access is denied", async () => {
      mocks.requireStateAccess.mockRejectedValue(new Error("Access denied."));
      enqueue("participants", participant);

      await expect(
        getParticipantBiometricDataAction(participantId),
      ).rejects.toThrow("Access denied.");

      expect(mocks.from).toHaveBeenCalledOnce();
    });

    it("returns no captures when the participant has no enrollment", async () => {
      enqueue("participants", participant);
      enqueue("participant_biometric_enrollments", {
        data: null,
        error: null,
      });
      enqueue("participant_biometric_exemptions", {
        data: null,
        error: null,
      });

      const result = await getParticipantBiometricDataAction(participantId);

      expect(result.captures).toEqual([]);
      expect(mocks.from).toHaveBeenCalledTimes(3);
    });
  });

  describe("getBiometricCaptureIndicatorsAction", () => {
    it("returns an empty list for empty input", async () => {
      const result = await getBiometricCaptureIndicatorsAction({
        participantIds: [],
      });

      expect(result).toEqual([]);
      expect(mocks.createClient).not.toHaveBeenCalled();
    });

    it("maps current captures to participant IDs", async () => {
      enqueue("participants", {
        data: [{ id: participantId, state_id: stateId }],
        error: null,
      });
      enqueue("participant_biometric_enrollments", {
        data: [{ id: enrollmentId, participant_id: participantId }],
        error: null,
      });
      enqueue("participant_biometric_captures", {
        data: [{
          enrollment_id: enrollmentId,
          thumb_position: "RIGHT",
          capture_status: "CAPTURED",
          captured_at: "2026-12-09T10:00:00Z",
        }],
        error: null,
      });

      const result = await getBiometricCaptureIndicatorsAction({
        participantIds: [participantId],
      });

      expect(result).toEqual([{
        participantId,
        position: "RIGHT",
        captureStatus: "CAPTURED",
        capturedAt: "2026-12-09T10:00:00Z",
      }]);
      expect(mocks.requireStateAccess).toHaveBeenCalledWith(stateId);
    });

    it("checks access to every distinct participant state", async () => {
      enqueue("participants", {
        data: [
          { id: participantId, state_id: stateId },
          { id: "00000000-0000-4000-8000-000000000006", state_id: otherStateId },
        ],
        error: null,
      });

      await getBiometricCaptureIndicatorsAction({
        participantIds: [
          participantId,
          "00000000-0000-4000-8000-000000000006",
        ],
      });

      expect(mocks.requireStateAccess).toHaveBeenCalledTimes(2);
      expect(mocks.requireStateAccess).toHaveBeenCalledWith(stateId);
      expect(mocks.requireStateAccess).toHaveBeenCalledWith(otherStateId);
    });

    it("rejects more than 100 participant IDs", async () => {
      const ids = Array.from(
        { length: 101 },
        (_, index) =>
          `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      );

      await expect(
        getBiometricCaptureIndicatorsAction({ participantIds: ids }),
      ).rejects.toThrow();

      expect(mocks.createClient).not.toHaveBeenCalled();
    });
  });

  describe("getBiometricQueueSummaryAction", () => {
    it("returns counts for all seven biometric statuses", async () => {
      const counts = [10, 20, 30, 4, 5, 6, 7];
      let index = 0;

      mocks.from.mockImplementation(() =>
        query({ count: counts[index++], error: null }),
      );

      const result = await getBiometricQueueSummaryAction({
        editionId,
        stateId,
      });

      expect(result).toEqual({
        NOT_ENROLLED: 10,
        PARTIALLY_ENROLLED: 20,
        ENROLLED: 30,
        CAPTURE_FAILED: 4,
        REVIEW_REQUIRED: 5,
        EXEMPTION_PENDING: 6,
        EXEMPTED: 7,
      });
      expect(mocks.from).toHaveBeenCalledTimes(7);
    });

    it("rejects a state administrator requesting nationwide counts", async () => {
      await expect(
        getBiometricQueueSummaryAction({
          editionId,
          stateId: "all",
        }),
      ).rejects.toThrow("Access denied.");

      expect(mocks.createClient).not.toHaveBeenCalled();
    });

    it("rejects a state administrator requesting another state", async () => {
      await expect(
        getBiometricQueueSummaryAction({
          editionId,
          stateId: otherStateId,
        }),
      ).rejects.toThrow("Access denied.");

      expect(mocks.createClient).not.toHaveBeenCalled();
    });

    it.each(["NATIONAL_ADMIN", "SUPER_ADMIN"] as const)(
      "allows %s to request nationwide counts",
      async (role) => {
        mocks.requireAdmin.mockResolvedValue({
          id: "admin-id",
          role,
          stateUuid: null,
        });
        mocks.from.mockImplementation(() =>
          query({ count: 3, error: null }),
        );

        const result = await getBiometricQueueSummaryAction({
          editionId,
          stateId: "all",
        });

        expect(result.ENROLLED).toBe(3);
        expect(mocks.requireStateAccess).not.toHaveBeenCalled();
      },
    );

    it("requires state access when a nationwide administrator selects a state", async () => {
      mocks.requireAdmin.mockResolvedValue({
        id: "admin-id",
        role: "SUPER_ADMIN",
        stateUuid: null,
      });

      await getBiometricQueueSummaryAction({ editionId, stateId });

      expect(mocks.requireStateAccess).toHaveBeenCalledWith(stateId);
    });

    it("rejects invalid filters before querying", async () => {
      await expect(
        getBiometricQueueSummaryAction({
          editionId: "invalid",
          stateId,
        }),
      ).rejects.toThrow();

      expect(mocks.createClient).not.toHaveBeenCalled();
    });
  });
});
