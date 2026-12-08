import { type ReactNode } from "react";
import { notFound } from "next/navigation";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

export default async function PendingIntegrationLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();

  if (
    process.env.NODE_ENV !== "development" ||
    process.env.NPCMS_ENABLE_DEMO_DATA !== "true"
  ) {
    notFound();
  }

  return (
    <>
      <div className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
        Development demonstration only.
        This module is not connected to operational records.
      </div>

      {children}
    </>
  );
}