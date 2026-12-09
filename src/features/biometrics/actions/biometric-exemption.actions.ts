"use server";

import { createClient } from "@/lib/supabase/server";

import {
  authorizeAction,
  authorizeExemptionReview,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

import {
  requestBiometricExemptionSchema,
  reviewBiometricExemptionSchema,
} from "../services/biometric-exemption.schema";

export async function requestBiometricExemptionAction(
  input: unknown
) {
  await authorizeAction(
    PERMISSIONS.BIOMETRICS_REQUEST_EXEMPTION
  );

  const values = requestBiometricExemptionSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "request_participant_biometric_exemption",
    {
      p_participant_id: values.participantId,
      p_reason: values.reason,
      p_description: values.description,
      p_evidence_document_id: values.evidenceDocumentId,
    }
  );

  if (error) throwDatabaseError(error);

  const exemption = data?.[0];

  if (!exemption) {
    throw new Error(
      "The biometric exemption request could not be submitted."
    );
  }

  return {
    success: true,
    exemptionId: exemption.exemption_id,
    exemptionStatus: exemption.exemption_status,
    biometricStatus: exemption.biometric_status,
  };
}

export async function reviewBiometricExemptionAction(
  input: unknown
) {
  const values = reviewBiometricExemptionSchema.parse(input);
  const supabase = await createClient();

  // Read the jurisdiction through RLS; never trust a client-supplied state ID.
  const { data: exemption, error: lookupError } = await supabase
    .from("participant_biometric_exemptions")
    .select("state_id")
    .eq("id", values.exemptionId)
    .maybeSingle();

  if (lookupError) throwDatabaseError(lookupError);

  if (!exemption) {
    throw new Error("Biometric exemption request was not found.");
  }

  await authorizeExemptionReview(
    exemption.state_id,
    values.decision
  );

  const { data, error } = await supabase.rpc(
    "review_participant_biometric_exemption",
    {
      p_exemption_id: values.exemptionId,
      p_decision: values.decision,
      p_review_remarks: values.reviewRemarks,
    }
  );

  if (error) throwDatabaseError(error);

  const result = data?.[0];

  if (!result) {
    throw new Error(
      "The biometric exemption request could not be reviewed."
    );
  }

  return {
    success: true,
    exemptionId: result.exemption_id,
    exemptionStatus: result.exemption_status,
    biometricStatus: result.biometric_status,
  };
}
