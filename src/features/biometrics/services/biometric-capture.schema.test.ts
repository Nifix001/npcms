import { describe, expect, it } from "vitest";

import {
  recordThumbprintCaptureSchema,
} from "./biometric-capture.schema";

const validInput = {
  participantId: "00000000-0000-4000-8000-000000000001",
  position: "LEFT",
  captureStatus: "CAPTURED",
  captureSource: "SIMULATED",
  quality: 90,
  deviceId: "NPCMS-DEMO-SCANNER",
};

describe("biometric thumbprint capture schema", () => {
  it("accepts a valid simulated left thumb capture", () => {
    expect(
      recordThumbprintCaptureSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it("accepts a right thumb capture without optional metadata", () => {
    const result = recordThumbprintCaptureSchema.safeParse({
      ...validInput,
      position: "RIGHT",
      quality: undefined,
      deviceId: undefined,
    });

    expect(result.success).toBe(true);
  });

  it("rejects hardware capture sources", () => {
    expect(
      recordThumbprintCaptureSchema.safeParse({
        ...validInput,
        captureSource: "HARDWARE",
      }).success
    ).toBe(false);
  });

  it("rejects invalid thumb positions and capture statuses", () => {
    expect(
      recordThumbprintCaptureSchema.safeParse({
        ...validInput,
        position: "UNKNOWN",
      }).success
    ).toBe(false);

    expect(
      recordThumbprintCaptureSchema.safeParse({
        ...validInput,
        captureStatus: "PENDING",
      }).success
    ).toBe(false);
  });

  it("rejects invalid quality scores", () => {
    for (const quality of [-1, 101, 50.5]) {
      expect(
        recordThumbprintCaptureSchema.safeParse({
          ...validInput,
          quality,
        }).success
      ).toBe(false);
    }
  });

  it("rejects invalid participant IDs and blank device IDs", () => {
    expect(
      recordThumbprintCaptureSchema.safeParse({
        ...validInput,
        participantId: "not-a-uuid",
      }).success
    ).toBe(false);

    expect(
      recordThumbprintCaptureSchema.safeParse({
        ...validInput,
        deviceId: "   ",
      }).success
    ).toBe(false);
  });
});
