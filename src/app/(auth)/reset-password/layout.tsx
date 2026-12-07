import type {
  ReactNode,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  getCurrentAdmin,
} from "@/features/auth/services/auth.service";

export default async function ResetPasswordLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    redirect("/forgot-password");
  }

  return children;
}
