"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";
import { throwDatabaseError } from "@/lib/database/database-error";

const summarySchema = z.object({
  editionId: z.string().uuid(),
  stateId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]),
});

export async function getVerificationQueueSummaryAction(
  input: unknown
) {
  const admin = await requireAdmin();

  const filters = summarySchema.parse(input);

  if (admin.role === "STATE_ADMIN") {
    if (
      !admin.stateUuid ||
      filters.stateId !== admin.stateUuid
    ) {
      throw new Error("Access denied.");
    }
  } else if (filters.stateId !== "all") {
    await requireStateAccess(filters.stateId);
  }

  const supabase = await createClient();

  function countStatus(
    status:
      | "PENDING"
      | "VERIFIED"
      | "CORRECTION_REQUIRED"
      | "REJECTED"
  ) {
    let query = supabase
      .from("participants")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("edition_id", filters.editionId)
      .eq("verification_status", status)
      .is("deleted_at", null);

    if (filters.stateId !== "all") {
      query = query.eq("state_id", filters.stateId);
    }

    return query;
  }

  const [
    pending,
    verified,
    correctionRequired,
    rejected,
  ] = await Promise.all([
    countStatus("PENDING"),
    countStatus("VERIFIED"),
    countStatus("CORRECTION_REQUIRED"),
    countStatus("REJECTED"),
  ]);

  for (const result of [
    pending,
    verified,
    correctionRequired,
    rejected,
  ]) {
    if (result.error) throwDatabaseError(result.error);
  }

  return {
    pending: pending.count ?? 0,
    verified: verified.count ?? 0,
    correctionRequired: correctionRequired.count ?? 0,
    rejected: rejected.count ?? 0,
  };
}
