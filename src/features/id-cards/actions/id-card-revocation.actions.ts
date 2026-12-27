"use server";

import { revalidatePath } from "next/cache";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import {
  revokeIdCard,
} from "../services/id-card-revocation.service";

import type {
  IdCardRevocationResult,
} from "../types/id-card-qr.types";

export async function revokeIdCardAction(
  input: unknown
): Promise<BulkActionResult<IdCardRevocationResult>> {
  try {
    const data = await revokeIdCard(input);

    revalidatePath("/id-cards");

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<IdCardRevocationResult>(
      error
    );
  }
}