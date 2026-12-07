
"use client";

import { useState } from "react";

import {
  useRouter,
} from "next/navigation";

import {
  toast,
} from "sonner";

import {
  logoutAction,
} from "../actions/auth.actions";

export function useLogout() {
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  async function logout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const result = await logoutAction();

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);

      router.replace("/login");
      router.refresh();
    } catch {
      toast.error(
        "Unable to sign out. Please try again."
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return {
    logout,
    isLoggingOut,
  };
}
