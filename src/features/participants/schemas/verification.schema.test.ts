import { describe, expect, it } from "vitest";
import { reviewParticipantVerificationSchema } from "./verification.schema";

const participantId = "550e8400-e29b-41d4-a716-446655440000";

describe("reviewParticipantVerificationSchema", () => {
  it("accepts VERIFIED without remarks", () => {
    const result = reviewParticipantVerificationSchema.safeParse({
      participantId,
      decision: "VERIFIED",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.reviewRemarks).toBeUndefined();
    }
  });

  it("trims optional VERIFIED remarks", () => {
    const result = reviewParticipantVerificationSchema.safeParse({
      participantId,
      decision: "VERIFIED",
      reviewRemarks: "  Documents checked.  ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.reviewRemarks).toBe("Documents checked.");
    }
  });

  it.each(["REJECTED", "CORRECTION_REQUIRED"] as const)(
    "requires remarks for %s",
    (decision) => {
      expect(
        reviewParticipantVerificationSchema.safeParse({
          participantId,
          decision,
        }).success,
      ).toBe(false);
    },
  );

  it.each(["REJECTED", "CORRECTION_REQUIRED"] as const)(
    "accepts remarks for %s",
    (decision) => {
      expect(
        reviewParticipantVerificationSchema.safeParse({
          participantId,
          decision,
          reviewRemarks: "Please review the submitted information.",
        }).success,
      ).toBe(true);
    },
  );

  it("rejects whitespace-only remarks for rejection", () => {
    expect(
      reviewParticipantVerificationSchema.safeParse({
        participantId,
        decision: "REJECTED",
        reviewRemarks: "   ",
      }).success,
    ).toBe(false);
  });

  it("rejects remarks longer than 2000 characters", () => {
    expect(
      reviewParticipantVerificationSchema.safeParse({
        participantId,
        decision: "VERIFIED",
        reviewRemarks: "a".repeat(2001),
      }).success,
    ).toBe(false);
  });

  it("rejects an invalid participant ID", () => {
    expect(
      reviewParticipantVerificationSchema.safeParse({
        participantId: "invalid-id",
        decision: "VERIFIED",
      }).success,
    ).toBe(false);
  });

  it("rejects an unsupported decision", () => {
    expect(
      reviewParticipantVerificationSchema.safeParse({
        participantId,
        decision: "PENDING",
      }).success,
    ).toBe(false);
  });
});
