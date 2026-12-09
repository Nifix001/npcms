"use server";

import { createClient } from "@/lib/supabase/server";
import { authorizeVerification } from "@/features/authorization/services/authorization.service";
import { throwDatabaseError } from "@/lib/database/database-error";
import { reviewParticipantVerificationSchema } from "../schemas/verification.schema";

export async function reviewParticipantVerificationAction(input: unknown) {
  const values = reviewParticipantVerificationSchema.parse(input);
  const supabase = await createClient();

  const { data: participant, error: lookupError } = await supabase
    .from("participants")
    .select("state_id")
    .eq("id", values.participantId)
    .maybeSingle();

  if (lookupError) {
    throwDatabaseError(lookupError);
  }

  if (!participant) {
    throw new Error("Participant was not found or is unavailable.");
  }

  await authorizeVerification(participant.state_id, values.decision);

  const { data, error } = await supabase.rpc(
    "review_participant_verification",
    {
      p_participant_id: values.participantId,
      p_decision: values.decision,
      p_review_remarks: values.reviewRemarks,
    },
  );

  if (error) {
    throwDatabaseError(error);
  }

  const result = data?.[0];

  if (!result) {
    throw new Error("The verification review could not be completed.");
  }

  return {
    success: true,
    historyId: result.history_id,
    participantId: result.participant_id,
    previousStatus: result.previous_status,
    verificationStatus: result.verification_status,
    verifiedAt: result.verified_at,
    verifiedBy: result.verified_by,
  };
}
