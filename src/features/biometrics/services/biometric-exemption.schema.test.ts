import { describe, expect, it } from "vitest";

import {
  requestBiometricExemptionSchema,
  reviewBiometricExemptionSchema,
} from "./biometric-exemption.schema";

const PARTICIPANT_ID =
  "00000000-0000-4000-8000-000000000001";

const DOCUMENT_ID =
  "00000000-0000-4000-8000-000000000002";

const EXEMPTION_ID =
  "00000000-0000-4000-8000-000000000003";

describe("biometric exemption request schema", () => {
  const validInput = {
    participantId: PARTICIPANT_ID,
    reason: "PHYSICAL_LIMITATION",
    description: "Participant has a documented physical limitation.",
    evidenceDocumentId: DOCUMENT_ID,
  };

  it("accepts a valid exemption request", () => {
    expect(
      requestBiometricExemptionSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it("accepts each supported exemption reason", () => {
    for (const reason of [
      "PHYSICAL_LIMITATION",
      "PERSISTENT_CAPTURE_FAILURE",
      "OTHER",
    ]) {
      expect(
        requestBiometricExemptionSchema.safeParse({
          ...validInput,
          reason,
        }).success
      ).toBe(true);
    }
  });

  it("rejects invalid identifiers and reasons", () => {
    expect(
      requestBiometricExemptionSchema.safeParse({
        ...validInput,
        participantId: "invalid",
      }).success
    ).toBe(false);

    expect(
      requestBiometricExemptionSchema.safeParse({
        ...validInput,
        reason: "UNKNOWN",
      }).success
    ).toBe(false);
  });

  it("rejects descriptions outside the allowed length", () => {
    for (const description of ["Too short", "x".repeat(2001)]) {
      expect(
        requestBiometricExemptionSchema.safeParse({
          ...validInput,
          description,
        }).success
      ).toBe(false);
    }
  });

  it("rejects an invalid evidence document ID", () => {
    expect(
      requestBiometricExemptionSchema.safeParse({
        ...validInput,
        evidenceDocumentId: "invalid",
      }).success
    ).toBe(false);
  });
});

describe("biometric exemption review schema", () => {
  const validInput = {
    exemptionId: EXEMPTION_ID,
    decision: "APPROVED",
    reviewRemarks: "Evidence reviewed and exemption approved.",
  };

  it("accepts a valid approval", () => {
    expect(
      reviewBiometricExemptionSchema.safeParse(validInput).success
    ).toBe(true);
  });

  it("accepts a valid rejection", () => {
    expect(
      reviewBiometricExemptionSchema.safeParse({
        ...validInput,
        decision: "REJECTED",
      }).success
    ).toBe(true);
  });

  it("rejects invalid decisions and exemption IDs", () => {
    expect(
      reviewBiometricExemptionSchema.safeParse({
        ...validInput,
        decision: "PENDING",
      }).success
    ).toBe(false);

    expect(
      reviewBiometricExemptionSchema.safeParse({
        ...validInput,
        exemptionId: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects blank and oversized review remarks", () => {
    for (const reviewRemarks of ["   ", "x".repeat(1001)]) {
      expect(
        reviewBiometricExemptionSchema.safeParse({
          ...validInput,
          reviewRemarks,
        }).success
      ).toBe(false);
    }
  });
});
