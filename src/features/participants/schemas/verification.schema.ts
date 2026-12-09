import { z } from "zod";

export const reviewParticipantVerificationSchema = z
  .object({
    participantId: z.string().uuid(),
    decision: z.enum([
      "VERIFIED",
      "REJECTED",
      "CORRECTION_REQUIRED",
    ]),
    reviewRemarks: z
      .string()
      .trim()
      .max(2000)
      .transform((value) => value || undefined)
      .optional(),
  })
  .superRefine((values, context) => {
    if (
      values.decision !== "VERIFIED" &&
      !values.reviewRemarks
    ) {
      context.addIssue({
        code: "custom",
        path: ["reviewRemarks"],
        message:
          "Review remarks are required for rejection or correction.",
      });
    }
  });

export type ReviewParticipantVerificationInput =
  z.infer<typeof reviewParticipantVerificationSchema>;
