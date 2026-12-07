import type {
  ReactNode,
} from "react";

import {
  redirect,
} from "next/navigation";

import {
  getCurrentAdmin,
} from "@/features/auth/services/auth.service";

export default async function LoginLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await getCurrentAdmin();

  if (admin) {
    redirect("/dashboard");
  }

  return children;
}
