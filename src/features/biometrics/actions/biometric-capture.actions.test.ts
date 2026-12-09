import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireAdmin: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/features/auth/services/auth.service", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("@/lib/database/database-error", () => ({
  throwDatabaseError: (error: { code?: string }) => {
    if (error.code === "42501") {
      throw new Error(
        "You are not authorized to perform this operation."
      );
    }

    throw new Error("The database operation could not be completed.");
  },
}));

import {
  recordThumbprintCaptureAction,
} from "./biometric-capture.actions";

const PARTICIPANT_ID =
  "00000000-0000-4000-8000-000000000001";

const CAPTURE_ID =
  "00000000-0000-4000-8000-000000000002";

const ENROLLMENT_ID =
  "00000000-0000-4000-8000-000000000003";

const validInput = {
  participantId: PARTICIPANT_ID,
  position: "LEFT",
  captureStatus: "CAPTURED",
  captureSource: "SIMULATED",
  quality: 90,
  deviceId: "NPCMS-DEMO-SCANNER",
};

describe("record thumbprint capture action", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.requireAdmin.mockResolvedValue({
      id: "00000000-0000-4000-8000-000000000004",
    });

    mocks.rpc.mockResolvedValue({
      data: [{
        out_capture_id: CAPTURE_ID,
        out_enrollment_id: ENROLLMENT_ID,
        out_biometric_status: "PARTIALLY_ENROLLED",
      }],
      error: null,
    });

    mocks.createClient.mockResolvedValue({
      rpc: mocks.rpc,
    });
  });

  it("records a simulated thumbprint through the database RPC", async () => {
    const result = await recordThumbprintCaptureAction(validInput);

    expect(mocks.requireAdmin).toHaveBeenCalledOnce();

    expect(mocks.rpc).toHaveBeenCalledWith(
      "record_participant_thumbprint_capture",
      {
        p_participant_id: PARTICIPANT_ID,
        p_thumb_position: "LEFT",
        p_capture_status: "CAPTURED",
        p_capture_source: "SIMULATED",
        p_quality: 90,
        p_device_id: "NPCMS-DEMO-SCANNER",
      }
    );

    expect(result).toEqual({
      success: true,
      captureId: CAPTURE_ID,
      enrollmentId: ENROLLMENT_ID,
      biometricStatus: "PARTIALLY_ENROLLED",
    });
  });

  it("omits optional metadata when it is not supplied", async () => {
    await recordThumbprintCaptureAction({
      ...validInput,
      position: "RIGHT",
      quality: null,
      deviceId: undefined,
    });

    expect(mocks.rpc).toHaveBeenCalledWith(
      "record_participant_thumbprint_capture",
      {
        p_participant_id: PARTICIPANT_ID,
        p_thumb_position: "RIGHT",
        p_capture_status: "CAPTURED",
        p_capture_source: "SIMULATED",
      }
    );
  });

  it("rejects hardware sources before calling the RPC", async () => {
    await expect(
      recordThumbprintCaptureAction({
        ...validInput,
        captureSource: "HARDWARE",
      })
    ).rejects.toThrow();

    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps database authorization errors to safe messages", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "Sensitive database details",
      },
    });

    await expect(
      recordThumbprintCaptureAction(validInput)
    ).rejects.toThrow(
      "You are not authorized to perform this operation."
    );
  });

  it("rejects an empty RPC result", async () => {
    mocks.rpc.mockResolvedValue({
      data: [],
      error: null,
    });

    await expect(
      recordThumbprintCaptureAction(validInput)
    ).rejects.toThrow(
      "The biometric capture could not be recorded."
    );
  });
});
