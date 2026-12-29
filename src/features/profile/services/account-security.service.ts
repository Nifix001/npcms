import "server-only";

import {
  createClient as createIsolatedClient,
} from "@supabase/supabase-js";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  authorizeAction,
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  changeAdministratorPasswordSchema,
} from "../schemas/profile.schema";

import {
  PROFILE_MESSAGES,
} from "../constants/profile.constants";

import type {
  ChangeAdministratorPasswordResult,
} from "../types/profile.types";

import {
  recordAdministratorAuditEvent,
} from "@/features/audit-logs/services/audit-recording.service";


function createPasswordVerificationClient() {

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {

    throw new BulkManagementError(
      "Authentication configuration is unavailable.",

      "INTERNAL_ERROR"
    );

  }

  return createIsolatedClient(
    url,
    key,
    {
      auth: {

        autoRefreshToken: false,

        persistSession: false,

        detectSessionInUrl: false,

      },
    }
  );
}


export async function changeMyAdministratorPassword(
  input: unknown
): Promise<ChangeAdministratorPasswordResult> {

  const admin =
    await authorizeAction(
      PERMISSIONS.PROFILE_UPDATE
    );

  const request =
    changeAdministratorPasswordSchema
      .parse(input);

  const supabase =
    await createClient();

  const {
    data: { user },
    error: userError,
  } =
    await supabase.auth.getUser();

  if (
    userError ||

    !user ||

    !user.email ||

    user.id !== admin.id
  ) {

    throw new AuthorizationError(
      "Unable to verify account identity."
    );

  }

  const verificationClient =
    createPasswordVerificationClient();

  const {
    data: verification,
    error: verificationError,
  } =
    await verificationClient.auth
      .signInWithPassword({

        email: user.email,

        password:
          request.currentPassword,

      });

  if (
    verificationError ||

    !verification.user ||

    verification.user.id !== user.id ||

    !verification.session
  ) {

    if (verification.session) {

      await verificationClient.auth
        .signOut({
          scope: "local",
        });

    }

    throw new BulkManagementError(
      PROFILE_MESSAGES.INVALID_CURRENT_PASSWORD,

      "VALIDATION_ERROR"
    );

  }

  try {

    // Recheck administrator access before mutation.

    const currentAdmin =
      await authorizeAction(
        PERMISSIONS.PROFILE_UPDATE
      );

    if (
      currentAdmin.id !== user.id
    ) {

      throw new AuthorizationError(
        "Account identity mismatch."
      );

    }

    // Use the freshly authenticated session.

    const {
      data: updated,
      error: updateError,
    } =
      await verificationClient.auth
        .updateUser({

          password:
            request.newPassword,

        });

    try {

      await recordAdministratorAuditEvent(

        PERMISSIONS.PROFILE_UPDATE,

        {

          event: "PASSWORD_CHANGED",

          resourceId: admin.id,

          stateId: admin.role === "STATE_ADMIN"

            ? admin.stateUuid ?? undefined

            : undefined,

        }

      );

    } catch {

      console.error(

        "[NPCMS_SECURITY] Password changed but audit recording failed."

      );

    }

    if (
      updateError ||

      !updated.user ||

      updated.user.id !== user.id
    ) {

      throw new BulkManagementError(
        PROFILE_MESSAGES.PASSWORD_CHANGE_FAILED,

        "VALIDATION_ERROR"
      );

    }

    // Revoke refresh sessions other than the
    // freshly authenticated verification session.

    const {
      error: revokeError,
    } =
      await verificationClient.auth
        .signOut({
          scope: "others",
        });

    return {

      changed: true,

      otherSessionsRevoked:
        !revokeError,

    };

  } finally {

    // Destroy the temporary verification session.

    await verificationClient.auth
      .signOut({
        scope: "local",
      });

  }
}