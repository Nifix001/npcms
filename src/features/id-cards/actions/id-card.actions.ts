"use server";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  authorizeIdCardAccess,
} from "../services/id-card-authorization.service";

import {
  listIdCards,
  getIdCardHistory,
  getIdCardSummary,
} from "../services/id-card-query.service";

import type {
  IdCardAccessScope,
  IdCardListResult,
  IdCardHistoryResult,
  IdCardSummary,
} from "../types/id-card.types";

async function executeAction<T>(
  operation: () => Promise<T>
): Promise<BulkActionResult<T>> {
  try {
    const data =
      await operation();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<T>(
      error
    );
  }
}

export async function getIdCardAccessAction():
  Promise<BulkActionResult<IdCardAccessScope>> {
  return executeAction(
    () => authorizeIdCardAccess("VIEW")
  );
}

export async function listIdCardsAction(
  input: unknown = {}
): Promise<BulkActionResult<IdCardListResult>> {
  return executeAction(
    () => listIdCards(input)
  );
}

export async function getIdCardHistoryAction(
  input: unknown
): Promise<BulkActionResult<IdCardHistoryResult>> {
  return executeAction(
    () => getIdCardHistory(input)
  );
}

export async function getIdCardSummaryAction(
  input: unknown = {}
): Promise<BulkActionResult<IdCardSummary>> {
  return executeAction(
    () => getIdCardSummary(input)
  );
}