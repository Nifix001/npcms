import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  authorizeAction: vi.fn(),
  authorizeExemptionReview: vi.fn(),
  throwDatabaseError: vi.fn(),
  rpc: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/features/authorization/services/authorization.service", () => ({
  authorizeAction: mocks.authorizeAction,
  authorizeExemptionReview: mocks.authorizeExemptionReview,
}));

vi.mock("@/features/authorization/constants/permissions", () => ({
  PERMISSIONS: {
    BIOMETRICS_REQUEST_EXEMPTION: "biometrics.request_exemption",
  },
}));

vi.mock("@/lib/database/database-error", () => ({
  throwDatabaseError: mocks.throwDatabaseError,
}));

import {
  requestBiometricExemptionAction,
  reviewBiometricExemptionAction,
} from "./biometric-exemption.actions";

const PARTICIPANT_ID =
  "00000000-0000-4000-8000-000000000001";

const DOCUMENT_ID =
  "00000000-0000-4000-8000-000000000002";

const EXEMPTION_ID =
  "00000000-0000-4000-8000-000000000003";

const STATE_ID =
  "00000000-0000-4000-8000-000000000004";

const validRequest = {
  participantId: PARTICIPANT_ID,
  reason: "PHYSICAL_LIMITATION",
  description: "Participant has a documented physical limitation.",
  evidenceDocumentId: DOCUMENT_ID,
};

const validReview = {
  exemptionId: EXEMPTION_ID,
  decision: "APPROVED",
  reviewRemarks: "Evidence reviewed and exemption approved.",
};

describe("request biometric exemption action", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.authorizeAction.mockResolvedValue({
      id: "admin-id",
    });

    mocks.rpc.mockResolvedValue({
      data: [{
        exemption_id: EXEMPTION_ID,
        exemption_status: "PENDING",
        biometric_status: "EXEMPTION_PENDING",
      }],
      error: null,
    });

    mocks.createClient.mockResolvedValue({
      rpc: mocks.rpc,
    });

    mocks.throwDatabaseError.mockImplementation(() => {
      throw new Error(
        "The database operation could not be completed."
      );
    });
  });

  it("submits a valid exemption request", async () => {
    const result =
      await requestBiometricExemptionAction(validRequest);

    expect(mocks.authorizeAction).toHaveBeenCalledWith(
      "biometrics.request_exemption"
    );

    expect(mocks.rpc).toHaveBeenCalledWith(
      "request_participant_biometric_exemption",
      {
        p_participant_id: PARTICIPANT_ID,
        p_reason: "PHYSICAL_LIMITATION",
        p_description:
          "Participant has a documented physical limitation.",
        p_evidence_document_id: DOCUMENT_ID,
      }
    );

    expect(result).toEqual({
      success: true,
      exemptionId: EXEMPTION_ID,
      exemptionStatus: "PENDING",
      biometricStatus: "EXEMPTION_PENDING",
    });
  });

  it("does not call the RPC when permission is denied", async () => {
    mocks.authorizeAction.mockRejectedValue(
      new Error("Permission denied.")
    );

    await expect(
      requestBiometricExemptionAction(validRequest)
    ).rejects.toThrow("Permission denied.");

    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects invalid input before calling the RPC", async () => {
    await expect(
      requestBiometricExemptionAction({
        ...validRequest,
        reason: "UNKNOWN",
      })
    ).rejects.toThrow();

    expect(mocks.authorizeAction).toHaveBeenCalledOnce();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps database errors to safe messages", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "Sensitive details" },
    });

    await expect(
      requestBiometricExemptionAction(validRequest)
    ).rejects.toThrow(
      "The database operation could not be completed."
    );

    expect(mocks.throwDatabaseError).toHaveBeenCalledOnce();
  });

  it("rejects an empty RPC response", async () => {
    mocks.rpc.mockResolvedValue({
      data: [],
      error: null,
    });

    await expect(
      requestBiometricExemptionAction(validRequest)
    ).rejects.toThrow(
      "The biometric exemption request could not be submitted."
    );
  });
});

describe("review biometric exemption action", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.authorizeExemptionReview.mockResolvedValue({
      id: "admin-id",
    });

    mocks.rpc.mockResolvedValue({
      data: [{
        exemption_id: EXEMPTION_ID,
        exemption_status: "APPROVED",
        biometric_status: "EXEMPTED",
      }],
      error: null,
    });

    mocks.maybeSingle.mockResolvedValue({
      data: { state_id: STATE_ID },
      error: null,
    });

    mocks.eq.mockReturnValue({
      maybeSingle: mocks.maybeSingle,
    });

    mocks.select.mockReturnValue({
      eq: mocks.eq,
    });

    mocks.createClient.mockResolvedValue({
      from: vi.fn().mockReturnValue({
        select: mocks.select,
      }),
      rpc: mocks.rpc,
    });

    mocks.throwDatabaseError.mockImplementation(() => {
      throw new Error(
        "The database operation could not be completed."
      );
    });
  });

  it("authorizes the request state before approving", async () => {
    const result =
      await reviewBiometricExemptionAction(validReview);

    expect(mocks.select).toHaveBeenCalledWith("state_id");
    expect(mocks.eq).toHaveBeenCalledWith("id", EXEMPTION_ID);

    expect(mocks.authorizeExemptionReview).toHaveBeenCalledWith(
      STATE_ID,
      "APPROVED"
    );

    expect(mocks.rpc).toHaveBeenCalledWith(
      "review_participant_biometric_exemption",
      {
        p_exemption_id: EXEMPTION_ID,
        p_decision: "APPROVED",
        p_review_remarks:
          "Evidence reviewed and exemption approved.",
      }
    );

    expect(result).toEqual({
      success: true,
      exemptionId: EXEMPTION_ID,
      exemptionStatus: "APPROVED",
      biometricStatus: "EXEMPTED",
    });
  });

  it("does not call the RPC when state authorization fails", async () => {
    mocks.authorizeExemptionReview.mockRejectedValue(
      new Error("You cannot access this state.")
    );

    await expect(
      reviewBiometricExemptionAction(validReview)
    ).rejects.toThrow("You cannot access this state.");

    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rejects requests that cannot be found through RLS", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      reviewBiometricExemptionAction(validReview)
    ).rejects.toThrow(
      "Biometric exemption request was not found."
    );

    expect(mocks.authorizeExemptionReview).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("maps lookup database errors to safe messages", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "Sensitive details" },
    });

    await expect(
      reviewBiometricExemptionAction(validReview)
    ).rejects.toThrow(
      "The database operation could not be completed."
    );

    expect(mocks.throwDatabaseError).toHaveBeenCalledOnce();
    expect(mocks.authorizeExemptionReview).not.toHaveBeenCalled();
  });

  it("maps review RPC errors to safe messages", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "Sensitive details" },
    });

    await expect(
      reviewBiometricExemptionAction(validReview)
    ).rejects.toThrow(
      "The database operation could not be completed."
    );

    expect(mocks.throwDatabaseError).toHaveBeenCalledOnce();
  });

  it("rejects an empty review RPC response", async () => {
    mocks.rpc.mockResolvedValue({
      data: [],
      error: null,
    });

    await expect(
      reviewBiometricExemptionAction(validReview)
    ).rejects.toThrow(
      "The biometric exemption request could not be reviewed."
    );
  });

  it("rejects invalid review input before database access", async () => {
    await expect(
      reviewBiometricExemptionAction({
        ...validReview,
        decision: "PENDING",
      })
    ).rejects.toThrow();

    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
