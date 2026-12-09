"use server";

import { createClient } from "@/lib/supabase/server";

import { requireAdmin } from "@/features/auth/services/auth.service";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

import {
  recordThumbprintCaptureSchema,
} from "../services/biometric-capture.schema";

/**
 * Record a left or right thumbprint capture through the
 * database's transactional biometric capture operation.
 *
 * Hardware sources remain disabled until trusted hardware
 * integration is implemented.
 */
export async function recordThumbprintCaptureAction(
  input: unknown
) {
  await requireAdmin();

  const values = recordThumbprintCaptureSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "record_participant_thumbprint_capture",
    {
      p_participant_id: values.participantId,
      p_thumb_position: values.position,
      p_capture_status: values.captureStatus,
      p_capture_source: values.captureSource,
      ...(values.quality != null
        ? { p_quality: values.quality }
        : {}),
      ...(values.deviceId !== undefined
        ? { p_device_id: values.deviceId }
        : {}),
    }
  );

  if (error) throwDatabaseError(error);

  const capture = data?.[0];

  if (!capture) {
    throw new Error(
      "The biometric capture could not be recorded."
    );
  }

  return {
    success: true,
    captureId: capture.out_capture_id,
    enrollmentId: capture.out_enrollment_id,
    biometricStatus: capture.out_biometric_status,
  };
}
