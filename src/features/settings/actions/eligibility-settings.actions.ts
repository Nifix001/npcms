"use server";

import { revalidatePath } from "next/cache";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  getEditionEligibilitySettings,
  updateEditionEligibilitySettings,
  getParticipantVerificationReadiness,
} from "../services/eligibility-settings.service";

import type {
  EligibilitySettingsRecord,
  ParticipantVerificationReadiness,
} from "../types/eligibility-settings.types";

export async function getEditionEligibilitySettingsAction():
  Promise<BulkActionResult<EligibilitySettingsRecord>> {
  try {
    const data = await getEditionEligibilitySettings();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function updateEditionEligibilitySettingsAction(
  input: unknown
): Promise<BulkActionResult<EligibilitySettingsRecord>> {
  try {
    const data =
      await updateEditionEligibilitySettings(input);

    try {
      revalidatePath("/settings");
      revalidatePath("/verification");
      revalidatePath("/participants");
    } catch (error) {
      console.error(
        "Eligibility settings cache revalidation failed",
        error
      );
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}

export async function getParticipantVerificationReadinessAction(
  participantId: string
): Promise<
  BulkActionResult<ParticipantVerificationReadiness>
> {
  try {
    const data =
      await getParticipantVerificationReadiness(
        participantId
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError(error);
  }
}