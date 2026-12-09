"use server";

import { z } from "zod";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";
import { createClient } from "@/lib/supabase/server";
import { throwDatabaseError } from "@/lib/database/database-error";

import type { BiometricStatus } from "../types/biometric.types";

const participantIdSchema = z.string().uuid();

const captureIndicatorsSchema = z.object({
  participantIds: z.array(z.string().uuid()).max(100),
});

const summarySchema = z.object({
  editionId: z.string().uuid(),
  stateId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]),
});

const BIOMETRIC_STATUSES: BiometricStatus[] = [
  "NOT_ENROLLED",
  "PARTIALLY_ENROLLED",
  "ENROLLED",
  "CAPTURE_FAILED",
  "REVIEW_REQUIRED",
  "EXEMPTION_PENDING",
  "EXEMPTED",
];

export async function getParticipantBiometricDataAction(
  input: unknown
) {
  await requireAdmin();
  const participantId = participantIdSchema.parse(input);
  const supabase = await createClient();

  const participantResult = await supabase
    .from("participants")
    .select("id, state_id, biometric_status")
    .eq("id", participantId)
    .is("deleted_at", null)
    .maybeSingle();

  if (participantResult.error) {
    throwDatabaseError(participantResult.error);
  }

  const participant = participantResult.data;

  if (!participant) {
    throw new Error("Participant not found.");
  }

  await requireStateAccess(participant.state_id);

  const [
    enrollmentResult,
    exemptionResult,
  ] = await Promise.all([
    supabase
      .from("participant_biometric_enrollments")
      .select("*")
      .eq("participant_id", participantId)
      .is("archived_at", null)
      .maybeSingle(),

    supabase
      .from("participant_biometric_exemptions")
      .select("*")
      .eq("participant_id", participantId)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (enrollmentResult.error) {
    throwDatabaseError(enrollmentResult.error);
  }

  if (exemptionResult.error) {
    throwDatabaseError(exemptionResult.error);
  }

  let captures: Array<{
    id: string;
    thumb_position: string;
    capture_status: string;
    capture_source: string;
    quality: number | null;
    device_id: string | null;
    captured_at: string;
    captured_by: string;
    is_current: boolean;
  }> = [];

  if (enrollmentResult.data) {
    const capturesResult = await supabase
      .from("participant_biometric_captures")
      .select(
        "id, thumb_position, capture_status, capture_source, quality, device_id, captured_at, captured_by, is_current"
      )
      .eq("enrollment_id", enrollmentResult.data.id)
      .eq("is_current", true)
      .is("archived_at", null)
      .order("captured_at", { ascending: false });

    if (capturesResult.error) {
      throwDatabaseError(capturesResult.error);
    }

    captures = capturesResult.data ?? [];
  }

  return {
    participant,
    enrollment: enrollmentResult.data,
    captures,
    exemption: exemptionResult.data,
  };
}

export async function getBiometricCaptureIndicatorsAction(
  input: unknown
) {
  await requireAdmin();

  const { participantIds } =
    captureIndicatorsSchema.parse(input);

  if (participantIds.length === 0) {
    return [];
  }

  const supabase = await createClient();

  const participantsResult = await supabase
    .from("participants")
    .select("id, state_id")
    .in("id", participantIds)
    .is("deleted_at", null);

  if (participantsResult.error) {
    throwDatabaseError(participantsResult.error);
  }

  const participants = participantsResult.data ?? [];

  for (const stateId of new Set(
    participants.map((participant) => participant.state_id)
  )) {
    await requireStateAccess(stateId);
  }

  if (participants.length === 0) {
    return [];
  }

  const accessibleParticipantIds =
    participants.map((participant) => participant.id);

  const enrollmentsResult = await supabase
    .from("participant_biometric_enrollments")
    .select("id, participant_id")
    .in("participant_id", accessibleParticipantIds)
    .is("archived_at", null);

  if (enrollmentsResult.error) {
    throwDatabaseError(enrollmentsResult.error);
  }

  const enrollments = enrollmentsResult.data ?? [];

  if (enrollments.length === 0) {
    return [];
  }

  const enrollmentParticipantMap = new Map(
    enrollments.map((enrollment) => [
      enrollment.id,
      enrollment.participant_id,
    ])
  );

  const capturesResult = await supabase
    .from("participant_biometric_captures")
    .select(
      "enrollment_id, thumb_position, capture_status, captured_at"
    )
    .in(
      "enrollment_id",
      enrollments.map((enrollment) => enrollment.id)
    )
    .eq("is_current", true)
    .is("archived_at", null);

  if (capturesResult.error) {
    throwDatabaseError(capturesResult.error);
  }

  return (capturesResult.data ?? []).map((capture) => ({
    participantId:
      enrollmentParticipantMap.get(capture.enrollment_id)!,
    position: capture.thumb_position,
    captureStatus: capture.capture_status,
    capturedAt: capture.captured_at,
  }));
}

export async function getBiometricQueueSummaryAction(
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

  function countStatus(status: BiometricStatus) {
    let query = supabase
      .from("participants")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("edition_id", filters.editionId)
      .eq("biometric_status", status)
      .is("deleted_at", null);

    if (filters.stateId !== "all") {
      query = query.eq("state_id", filters.stateId);
    }

    return query;
  }

  const results = await Promise.all(
    BIOMETRIC_STATUSES.map((status) => countStatus(status))
  );

  for (const result of results) {
    if (result.error) {
      throwDatabaseError(result.error);
    }
  }

  return Object.fromEntries(
    BIOMETRIC_STATUSES.map((status, index) => [
      status,
      results[index].count ?? 0,
    ])
  ) as Record<BiometricStatus, number>;
}
