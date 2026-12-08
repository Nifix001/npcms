"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

const statsSchema = z.object({
  totalParticipants: z.number(),
  totalSchools: z.number(),
  verifiedParticipants: z.number(),
  pendingParticipants: z.number(),
  rejectedParticipants: z.number(),
});

export async function getDashboardStatsAction(
  editionId: string,
  stateId: string | null
) {
  await requireAdmin();

  const edition = z.string().uuid().parse(editionId);

  const state = z.string().uuid()
    .nullable()
    .parse(stateId);

  if (state) {
    await requireStateAccess(state);
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_dashboard_statistics",
    {
      p_edition_id: edition,
      ...(state ? { p_state_id: state } : {}),
    }
  );

  if (error) throwDatabaseError(error);

  return statsSchema.parse(data);
}