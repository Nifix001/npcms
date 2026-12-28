import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  createPrivilegedClient,
} from "@/lib/supabase/privileged";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeAdministratorRoleAssignment,
} from "./administrator-management-authorization.service";

import {
  administratorInvitationSchema,
  administratorInvitationReservationSchema,
  administratorInvitationResultSchema,
} from "../schemas/administrator-invitation.schema";

import {
  ADMINISTRATOR_INVITATION_MESSAGES,
  ADMINISTRATOR_INVITATION_ROUTES,
} from "../constants/administrator-invitation.constants";

import type {
  AdministratorInvitationResult,
} from "../types/administrator-invitation.types";

type InvitationFailureCode =
  | "AUTH_INVITATION_FAILED"
  | "PROVISIONING_FAILED"
  | "UNEXPECTED_FAILURE";

function getInvitationRedirectUrl(): string {
  const configuredUrl =
    process.env.NPCMS_PUBLIC_APP_URL;

  if (!configuredUrl) {
    throw new BulkManagementError(
      ADMINISTRATOR_INVITATION_MESSAGES
        .INVALID_URL,

      "INTERNAL_ERROR"
    );
  }

  let url: URL;

  try {
    url = new URL(configuredUrl);
  } catch {
    throw new BulkManagementError(
      ADMINISTRATOR_INVITATION_MESSAGES
        .INVALID_URL,

      "INTERNAL_ERROR"
    );
  }

  const localDevelopment =
    process.env.NODE_ENV !== "production" &&

    url.protocol === "http:" &&

    (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1"
    );

  if (
    (
      url.protocol !== "https:" &&
      !localDevelopment
    ) ||

    url.username ||

    url.password ||

    url.search ||

    url.hash ||

    url.pathname !== "/"
  ) {
    throw new BulkManagementError(
      ADMINISTRATOR_INVITATION_MESSAGES
        .INVALID_URL,

      "INTERNAL_ERROR"
    );
  }

  return new URL(
    ADMINISTRATOR_INVITATION_ROUTES.ACCEPT,

    url.origin
  ).toString();
}

export async function inviteAdministrator(
  input: unknown
): Promise<AdministratorInvitationResult> {
  const invitation =
    administratorInvitationSchema.parse(
      input
    );

  const { access } =
    await authorizeAdministratorRoleAssignment({
      role: invitation.role,

      stateId: invitation.stateId,
    });

  const redirectTo =
    getInvitationRedirectUrl();

  const supabase =
    await createClient();

  const privileged =
    createPrivilegedClient();

  // Reserve the invitation before
  // creating the authentication account.

  const {
    data: reservationData,
    error: reservationError,
  } = await supabase.rpc(
    "reserve_administrator_invitation",

    {
      p_request_id:
        invitation.requestId,

      p_email:
        invitation.email,

      p_full_name:
        invitation.fullName,

      p_role:
        invitation.role,

      p_state_id:
        invitation.stateId as string,
    }
  );

  if (reservationError) {
    if (
      reservationError.code === "23505"
    ) {
      throw new BulkManagementError(
        ADMINISTRATOR_INVITATION_MESSAGES
          .DUPLICATE,

        "CONFLICT"
      );
    }

    handleDatabaseError(
      reservationError
    );
  }

  const reservation =
    administratorInvitationReservationSchema.parse(
      reservationData
    );

  const invitationId =
    reservation.invitationId;

  // Recover an already completed request.

  if (reservation.reused) {
    if (
      reservation.status === "SENT" ||
      reservation.status === "ACCEPTED"
    ) {
      const {
        data: existing,
        error,
      } = await supabase
        .from("administrator_invitations")
        .select("id, auth_user_id")
        .eq("id", invitationId)
        .single();

      if (error) {
        handleDatabaseError(error);
      }

      if (!existing?.auth_user_id) {
        throw new BulkManagementError(
          ADMINISTRATOR_INVITATION_MESSAGES
            .INVALID_RESPONSE,

          "INTERNAL_ERROR"
        );
      }

      return {
        invitationId,

        userId:
          existing.auth_user_id,

        status: "SENT",
      };
    }

    throw new BulkManagementError(
      reservation.status === "PENDING"
        ? ADMINISTRATOR_INVITATION_MESSAGES
            .PROCESSING
        : ADMINISTRATOR_INVITATION_MESSAGES
            .FAILED,

      "CONFLICT"
    );
  }

  let authUserId: string | null = null;

  let failureCode: InvitationFailureCode =
    "UNEXPECTED_FAILURE";

  try {
    failureCode =
      "AUTH_INVITATION_FAILED";

    const {
      data: authData,
      error: authError,
    } =
      await privileged.auth.admin.inviteUserByEmail(
        invitation.email,

        {
          redirectTo,

          data: {
            full_name:
              invitation.fullName,

            npcms_invitation_id:
              invitationId,
          },
        }
      );

    if (
      authError ||
      !authData.user
    ) {
      throw new BulkManagementError(
        ADMINISTRATOR_INVITATION_MESSAGES
          .FAILED,

        "INTERNAL_ERROR"
      );
    }

    authUserId =
      authData.user.id;

    failureCode =
      "PROVISIONING_FAILED";

    const {
      data: provisioned,
      error: provisioningError,
    } = await privileged.rpc(
      "complete_administrator_invitation",

      {
        p_invitation_id:
          invitationId,

        p_actor_id:
          access.actorId,

        p_auth_user_id:
          authUserId,
      }
    );

    if (provisioningError) {
      handleDatabaseError(
        provisioningError
      );
    }

    return administratorInvitationResultSchema.parse(
      provisioned
    );

  } catch {
    // Do not automatically delete an Auth user.
    // The email may already have been delivered.

    const {
      error: recordingError,
    } = await privileged.rpc(
      "fail_administrator_invitation",

      {
        p_invitation_id:
          invitationId,

        p_actor_id:
          access.actorId,

        p_error_code:
          failureCode,

        p_auth_user_id:
          authUserId as string,
      }
    );

    if (recordingError) {
      console.error(
        "NPCMS invitation failure recording failed",

        {
          invitationId,

          code:
            recordingError.code,
        }
      );
    }

    throw new BulkManagementError(
      ADMINISTRATOR_INVITATION_MESSAGES
        .FAILED,

      "INTERNAL_ERROR"
    );
  }
}