
import "server-only";

import { cache } from "react";

import { redirect } from "next/navigation";

import {
  createClient,
} from "@/lib/supabase/server";

import type {
  AdminProfile,
  AdminRole,
} from "@/types/auth.types";

type SupabaseServerClient =
  Awaited<ReturnType<typeof createClient>>;

export async function resolveAdmin(
  supabase: SupabaseServerClient
): Promise<AdminProfile | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return null;
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select(
      "id, full_name, is_active"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    !profile.is_active
  ) {
    return null;
  }

  const {
    data: membership,
    error: membershipError,
  } = await supabase
    .from("admin_memberships")
    .select(
      "role, state_id, is_active"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    membershipError ||
    !membership ||
    !membership.is_active
  ) {
    return null;
  }

  const role: AdminRole = membership.role;

  let stateCode: string | null = null;
  let stateName: string | null = null;

  if (role === "STATE_ADMIN") {
    if (!membership.state_id) {
      return null;
    }

    const {
      data: state,
      error: stateError,
    } = await supabase
      .from("states")
      .select(
        "id, code, name, is_active"
      )
      .eq("id", membership.state_id)
      .maybeSingle();

    if (
      stateError ||
      !state ||
      !state.is_active
    ) {
      return null;
    }

    stateCode = state.code;
    stateName = state.name;
  }

  return {
    id: user.id,

    fullName: profile.full_name,
    email: user.email,

    role,

    stateId: stateCode,
    stateUuid: membership.state_id,
    stateName,

    isActive: true,
  };
}

export const getCurrentAdmin = cache(
  async (): Promise<AdminProfile | null> => {
    const supabase = await createClient();

    return resolveAdmin(supabase);
  }
);

export async function requireAdmin():
  Promise<AdminProfile> {
  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/login");
  }

  return admin;
}

export async function requireRole(
  allowedRoles: AdminRole[]
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (!allowedRoles.includes(admin.role)) {
    redirect("/dashboard");
  }

  return admin;
}

export async function requireStateAccess(
  stateUuid: string
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (
    admin.role === "STATE_ADMIN" &&
    admin.stateUuid !== stateUuid
  ) {
    throw new Error("Access denied.");
  }

  return admin;
}

export async function requireStateVerifier(
  stateUuid: string
): Promise<AdminProfile> {
  const admin = await requireAdmin();

  if (
    admin.role !== "STATE_ADMIN" ||
    admin.stateUuid !== stateUuid
  ) {
    throw new Error(
      "Only the assigned state administrator can verify participants."
    );
  }

  return admin;
}
