import { z } from "zod";

export const requestBiometricExemptionSchema = z.object({
  participantId: z.string().uuid(),
  reason: z.enum([
    "PHYSICAL_LIMITATION",
    "PERSISTENT_CAPTURE_FAILURE",
    "OTHER",
  ]),
  description: z.string().trim().min(10).max(2000),
  evidenceDocumentId: z.string().uuid(),
});

export const reviewBiometricExemptionSchema = z.object({
  exemptionId: z.string().uuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reviewRemarks: z.string().trim().min(1).max(1000),
});

export type RequestBiometricExemptionInput =
  z.infer<typeof requestBiometricExemptionSchema>;

export type ReviewBiometricExemptionInput =
  z.infer<typeof reviewBiometricExemptionSchema>;
