
"use server";

import { redirect } from "next/navigation";

import {
  revalidatePath,
} from "next/cache";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type LoginFormValues,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
} from "../schemas/auth.schema";

import {
  resolveAdmin,
} from "../services/auth.service";

import type {
  AuthActionResult,
} from "@/types/auth.types";

export async function loginAction(
  values: LoginFormValues
): Promise<AuthActionResult> {
  const parsed =
    loginSchema.safeParse(values);

  if (!parsed.success) {
    return {
      success: false,
      message:
        "Enter a valid email and password.",
    };
  }

  const supabase = await createClient();

  const { error } =
    await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

  if (error) {
    return {
      success: false,
      message:
        "Invalid credentials or unable to sign in.",
    };
  }

  const admin =
    await resolveAdmin(supabase);

  if (!admin) {
    await supabase.auth.signOut({
      scope: "local",
    });

    return {
      success: false,
      message:
        "This account is not authorized to access NPCMS.",
    };
  }

  revalidatePath("/", "layout");

  return {
    success: true,
    message: `Welcome, ${admin.fullName}.`,
  };
}

export async function logoutAction():
  Promise<AuthActionResult> {
  const supabase = await createClient();

  const { error } =
    await supabase.auth.signOut({
      scope: "local",
    });

  if (error) {
    return {
      success: false,
      message:
        "Unable to sign out. Please try again.",
    };
  }

  revalidatePath("/", "layout");

  return {
    success: true,
    message: "Signed out successfully.",
  };
}

export async function forgotPasswordAction(
  values: ForgotPasswordFormValues
): Promise<AuthActionResult> {
  const parsed =
    forgotPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return {
      success: false,
      message: "Enter a valid email address.",
    };
  }

  const supabase = await createClient();

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    return {
      success: false,
      message:
        "Password recovery is not configured.",
    };
  }

  const callbackUrl = new URL(
    "/auth/callback",
    appUrl
  );

  const { error } =
    await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      {
        redirectTo: callbackUrl.toString(),
      }
    );

  if (error) {
    console.error(
      "Password recovery request failed:",
      error.code
    );
  }

  // Generic response to avoid revealing
  // whether an account exists.
  return {
    success: true,
    message:
      "If an eligible account exists, password reset instructions will be sent to its email address.",
  };
}

export async function resetPasswordAction(
  values: ResetPasswordFormValues
): Promise<AuthActionResult> {
  const parsed =
    resetPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ??
        "Invalid password.",
    };
  }

  const supabase = await createClient();

  const admin =
    await resolveAdmin(supabase);

  if (!admin) {
    return {
      success: false,
      message:
        "Your session is invalid or your account is inactive.",
    };
  }

  const { error } =
    await supabase.auth.updateUser({
      password: parsed.data.password,
    });

  if (error) {
    return {
      success: false,
      message:
        "Unable to update password. Request a new recovery link and try again.",
    };
  }

  const { error: logoutError } =
    await supabase.auth.signOut({
      scope: "global",
    });

  if (logoutError) {
    return {
      success: false,
      message:
        "Password updated, but session termination failed. Please sign out.",
    };
  }

  revalidatePath("/", "layout");

  redirect("/login?reset=success");
}
