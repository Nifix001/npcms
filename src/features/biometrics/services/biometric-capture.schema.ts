import { z } from "zod";

export const recordThumbprintCaptureSchema = z.object({
  participantId: z.string().uuid(),
  position: z.enum(["LEFT", "RIGHT"]),
  captureStatus: z.enum(["CAPTURED", "FAILED"]),
  captureSource: z.literal("SIMULATED"),
  quality: z.number().int().min(0).max(100).nullable().optional(),
  deviceId: z.string().trim().min(1).max(200).optional(),
});

export type RecordThumbprintCaptureInput =
  z.infer<typeof recordThumbprintCaptureSchema>;
