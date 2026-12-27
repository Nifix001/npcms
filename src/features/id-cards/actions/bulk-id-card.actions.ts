"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  getBulkIdCardOptions,
  listBulkIdCardCandidates,
} from "../services/bulk-id-card-query.service";

import type {
  BulkIdCardOptions,
  BulkIdCardCandidateResult,
} from "../types/bulk-id-card.types";

export async function getBulkIdCardOptionsAction():
  Promise<
    BulkActionResult<BulkIdCardOptions>
  > {
  try {
    return {
      success: true,

      data:
        await getBulkIdCardOptions(),
    };
  } catch (error) {
    return handleBulkActionError<
      BulkIdCardOptions
    >(error);
  }
}

export async function listBulkIdCardCandidatesAction(
  input: unknown = {}
): Promise<
  BulkActionResult<
    BulkIdCardCandidateResult
  >
> {
  try {
    return {
      success: true,

      data:
        await listBulkIdCardCandidates(
          input
        ),
    };
  } catch (error) {
    return handleBulkActionError<
      BulkIdCardCandidateResult
    >(error);
  }
}