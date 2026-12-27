"use server";

import { revalidatePath } from "next/cache";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getIdCardEligibility,
} from "../services/id-card-eligibility.service";

import {
  issueParticipantIdCard,
} from "../services/id-card-issuance.service";

import type {
  IdCardEligibility,
  IdCardIssuanceResult,
} from "../types/id-card-issuance.types";

export async function getIdCardEligibilityAction(
  input: unknown
): Promise<
  BulkActionResult<IdCardEligibility>
> {
  try {
    const data =
      await getIdCardEligibility(input);

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardEligibility
    >(error);
  }
}

export async function issueParticipantIdCardAction(
  input: unknown
): Promise<
  BulkActionResult<IdCardIssuanceResult>
> {
  try {
    const data =
      await issueParticipantIdCard(input);

    revalidatePath("/id-cards");

    revalidatePath("/participants");

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<
      IdCardIssuanceResult
    >(error);
  }
}