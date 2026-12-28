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
  inviteAdministrator,
} from "../services/administrator-invitation.service";

import type {
  AdministratorInvitationResult,
} from "../types/administrator-invitation.types";

export async function inviteAdministratorAction(
  input: unknown
): Promise<
  BulkActionResult<AdministratorInvitationResult>
> {
  try {
    const data =
      await inviteAdministrator(
        input
      );

    revalidatePath(
      "/administrators"
    );

    revalidatePath(
      "/administrators/invite"
    );

    return {
      success: true,

      data,
    };

  } catch (error) {
    return handleBulkActionError<
      AdministratorInvitationResult
    >(error);
  }
}