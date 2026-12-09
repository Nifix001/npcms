"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";
import { throwDatabaseError } from "@/lib/database/database-error";
import {
  createSupabaseDocumentReference,
} from "@/features/documents/services/document-reference";

export async function getParticipantVerificationReviewDataAction(
  input: unknown
) {
  await requireAdmin();

  const participantId = z.string().uuid().parse(input);
  const supabase = await createClient();

  const { data: edition, error: editionError } = await supabase
    .from("championship_editions")
    .select("id")
    .eq("is_current", true)
    .maybeSingle();

  if (editionError) throwDatabaseError(editionError);

  if (!edition) {
    throw new Error("No active championship edition was found.");
  }

  const { data: participant, error: participantError } =
    await supabase
      .from("participants")
      .select(`
        id,
        registration_id,
        surname,
        first_name,
        other_names,
        state_id,
        verification_status,
        biometric_status,
        schools(name),
        states!inner(id, code, name, is_active)
      `)
      .eq("id", participantId)
      .eq("edition_id", edition.id)
      .eq("states.is_active", true)
      .is("deleted_at", null)
      .maybeSingle();

  if (participantError) throwDatabaseError(participantError);

  if (!participant) {
    throw new Error(
      "Participant not found in the active championship edition."
    );
  }

  await requireStateAccess(participant.state_id);

  const documentQuery = () =>
    supabase
      .from("participant_documents")
      .select("id")
      .eq("participant_id", participantId)
      .eq("upload_status", "READY")
      .eq("is_current", true)
      .is("storage_deleted_at", null);

  const [
    { data: photo, error: photoError },
    { data: signedForm, error: signedFormError },
    { data: enrollment, error: enrollmentError },
    { data: history, error: historyError },
  ] = await Promise.all([
    documentQuery()
      .eq("document_type", "PASSPORT_PHOTO")
      .maybeSingle(),

    documentQuery()
      .eq("document_type", "SIGNED_REGISTRATION_FORM")
      .maybeSingle(),

    supabase
      .from("participant_biometric_enrollments")
      .select("id")
      .eq("participant_id", participantId)
      .is("archived_at", null)
      .maybeSingle(),

    supabase
      .from("participant_verification_history")
      .select(`
        id,
        previous_status,
        decision,
        remarks,
        reviewed_by,
        reviewed_at
      `)
      .eq("participant_id", participantId)
      .order("reviewed_at", { ascending: false })
      .limit(50),
  ]);

  if (photoError) throwDatabaseError(photoError);
  if (signedFormError) throwDatabaseError(signedFormError);
  if (enrollmentError) throwDatabaseError(enrollmentError);
  if (historyError) throwDatabaseError(historyError);

  let captures: {
    thumb_position: string;
  }[] = [];

  if (enrollment) {
    const { data, error } = await supabase
      .from("participant_biometric_captures")
      .select("thumb_position")
      .eq("enrollment_id", enrollment.id)
      .eq("state_id", participant.state_id)
      .eq("capture_status", "CAPTURED")
      .eq("is_current", true)
      .is("archived_at", null);

    if (error) throwDatabaseError(error);

    captures = data ?? [];
  }

  const reviewerIds = [
    ...new Set((history ?? []).map((record) => record.reviewed_by)),
  ];

  const reviewerNames = new Map<string, string>();

  if (reviewerIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", reviewerIds);

    if (error) throwDatabaseError(error);

    for (const reviewer of data ?? []) {
      reviewerNames.set(reviewer.id, reviewer.full_name);
    }
  }

  return {
    participant: {
      id: participant.id,
      registrationId: participant.registration_id,
      surname: participant.surname,
      firstName: participant.first_name,
      otherNames: participant.other_names ?? "",
      stateId: participant.states.code,
      stateUuid: participant.state_id,
      stateName: participant.states.name,
      schoolName: participant.schools?.name ?? "",
      verificationStatus: participant.verification_status,
      biometricStatus: participant.biometric_status,
      passportPhoto: photo
        ? createSupabaseDocumentReference(photo.id)
        : "",
      signedForm: signedForm
        ? createSupabaseDocumentReference(signedForm.id)
        : "",
    },
    enrollment: {
      leftThumb: captures.some(
        (capture) => capture.thumb_position === "LEFT"
      ),
      rightThumb: captures.some(
        (capture) => capture.thumb_position === "RIGHT"
      ),
    },
    history: (history ?? []).map((record) => ({
      id: record.id,
      previousStatus: record.previous_status,
      decision: record.decision,
      remarks: record.remarks ?? "",
      reviewerName:
        reviewerNames.get(record.reviewed_by) ?? "Administrator",
      reviewedAt: record.reviewed_at,
    })),
  };
}
