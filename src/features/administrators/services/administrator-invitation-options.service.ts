import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  AuthorizationError,
} from "@/features/authorization/services/authorization.service";

import {
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  getAdministratorManagementAccess,
} from "./administrator-management-authorization.service";

import type {
  AdministratorInvitationOptions,
} from "../types/administrator-invitation.types";

import type {
  AssignableAdministratorRole,
} from "../types/administrator-management.types";

export async function getAdministratorInvitationOptions():
  Promise<AdministratorInvitationOptions> {

  const access =
    await getAdministratorManagementAccess();

  if (
    !access.canManageStateAdministrators
  ) {
    throw new AuthorizationError(
      "You cannot invite administrators."
    );
  }

  const roles: AssignableAdministratorRole[] =
    ["STATE_ADMIN"];

  if (
    access.canManageNationalAdministrators
  ) {
    roles.unshift(
      "NATIONAL_ADMIN"
    );
  }

  const supabase =
    await createClient();

  const {
    data: states,
    error,
  } = await supabase
    .from("states")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  if (error) {
    handleDatabaseError(error);
  }

  return {
    roles,

    states: states ?? [],
  };
}