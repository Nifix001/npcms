"use server";

import {
  revalidatePath,
} from "next/cache";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  reissueParticipantIdCard,
} from "../services/id-card-reissuance.service";

import {
  getParticipantIdCardLifecycle,
} from "../services/id-card-lifecycle.service";

import type {
  IdCardReissuanceResult,
  ParticipantIdCardLifecycle,
} from "../types/id-card-lifecycle.types";

export async function reissueParticipantIdCardAction(
  input: unknown
): Promise<
  BulkActionResult<IdCardReissuanceResult>
> {
  try {
    const data =
      await reissueParticipantIdCard(
        input
      );

    revalidatePath(
      "/id-cards"
    );

    revalidatePath(
      "/participants"
    );

    revalidatePath(
      `/participants/${data.participantId}`
    );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardReissuanceResult
    >(error);
  }
}

export async function getParticipantIdCardLifecycleAction(
  input: unknown
): Promise<
  BulkActionResult<ParticipantIdCardLifecycle>
> {
  try {
    const data =
      await getParticipantIdCardLifecycle(
        input
      );

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      ParticipantIdCardLifecycle
    >(error);
  }
}