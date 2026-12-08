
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

import type {
  DashboardData,
} from "../types/dashboard.types";

const dashboardDataSchema = z.object({
  stats: z.object({
    totalParticipants: z.number(),
    totalSchools: z.number(),
    verifiedParticipants: z.number(),
    pendingParticipants: z.number(),
    rejectedParticipants: z.number(),
  }),

  trends: z.array(
    z.object({
      month: z.string(),
      registered: z.number(),
      verified: z.number(),
    })
  ),

  biometrics: z.object({
    enrolled: z.number(),
    partial: z.number(),
    exempted: z.number(),
    notEnrolled: z.number(),
  }),

  registrationSummary: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      participants: z.number(),
      schools: z.number().optional(),
      verified: z.number(),
      pending: z.number(),
      rejected: z.number(),
    })
  ),

  recentParticipants: z.array(
    z.object({
      id: z.string(),
      registrationId: z.string(),
      fullName: z.string(),
      school: z.string().nullable(),
      state: z.string().nullable(),
      status: z.enum([
        "VERIFIED",
        "PENDING",
        "REJECTED",
        "CORRECTION_REQUIRED",
      ]),
      registeredAt: z.string(),
    })
  ),

  recentActivities: z.array(
    z.object({
      id: z.string(),
      type: z.enum([
        "REGISTRATION",
        "VERIFICATION",
        "BIOMETRIC",
        "IMPORT",
        "DOCUMENT",
        "EXPORT",
      ]),
      title: z.string(),
      description: z.string(),
      timestamp: z.string(),
    })
  ),
});

export async function getDashboardOverviewAction(
  editionId: string,
  stateId: string | null
): Promise<DashboardData> {

  await requireAdmin();

  const edition = z.string().uuid().parse(editionId);

  const state = z.string()
    .uuid()
    .nullable()
    .parse(stateId);

  if (state) {
    await requireStateAccess(state);
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_dashboard_overview",
    {
      p_edition_id: edition,
      p_state_id: state ?? undefined,
    }
  );

  if (error) {
    throwDatabaseError(error);
  }

  if (!data) {
    throw new Error(
      "Dashboard data could not be retrieved."
    );
  }

  return dashboardDataSchema.parse(
    data
  ) as DashboardData;
}
