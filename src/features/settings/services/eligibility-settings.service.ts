import "server-only";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  eligibilitySettingsRecordSchema,
  participantVerificationReadinessSchema,
  updateEligibilitySettingsSchema,
} from "../schemas/eligibility-settings.schema";

import type {
  EligibilitySettingsRecord,
  ParticipantVerificationReadiness,
} from "../types/eligibility-settings.types";

export async function getEditionEligibilitySettings():
  Promise<EligibilitySettingsRecord> {
  await authorizeAction(PERMISSIONS.SETTINGS_VIEW);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_edition_eligibility_settings"
  );

  if (error) {
    handleDatabaseError(error);
  }

  return eligibilitySettingsRecordSchema.parse(data);
}

export async function updateEditionEligibilitySettings(
  input: unknown
): Promise<EligibilitySettingsRecord> {
  await authorizeAction(PERMISSIONS.SETTINGS_UPDATE);

  const values =
    updateEligibilitySettingsSchema.parse(input);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "update_edition_eligibility_settings",
    {
      p_request_id: values.requestId,
      p_edition_id: values.editionId,
      p_expected_version: values.expectedVersion,

      // PostgreSQL accepts explicit null values.
      p_minimum_age: values.minimumAge!,
      p_maximum_age: values.maximumAge!,
      p_reference_date: values.referenceDate!,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return eligibilitySettingsRecordSchema.parse(data);
}

export async function getParticipantVerificationReadiness(
  participantId: string
): Promise<ParticipantVerificationReadiness> {
  await authorizeAction(PERMISSIONS.VERIFICATION_VIEW);

  const id = z.uuid().parse(participantId);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_participant_verification_readiness",
    {
      p_participant_id: id,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return participantVerificationReadinessSchema.parse(
    data
  );
}