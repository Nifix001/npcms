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
} from "../services/document-reference";

import type {
  VerificationStatus,
} from "@/features/verification/types/verification.types";

import type {
  DocumentType,
} from "../types/document.types";

import type {
  DocumentManagementParticipant,
  DocumentManagementSummary,
  ParticipantDocumentHistoryItem,
} from "../types/document-management.types";

const participantFiltersSchema = z.object({
  search: z.string().trim().max(100).default(""),
  stateCode: z.union([
    z.literal("all"),
    z.string().trim().regex(/^[A-Z]{2,3}$/i),
  ]).default("all"),
  documentFilter: z.enum([
    "all",
    "uploaded",
    "missing",
    "exemption",
  ]).default("all"),
  page: z.number().int().min(1).max(100000).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

const historyFiltersSchema = z.object({
  participantId: z.string().uuid().nullable().optional(),
  page: z.number().int().min(1).max(100000).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
});

/**
 * Returns participants and their document statuses for the active edition.
 * State filtering and authorization are enforced again by the database RPC.
 */
export async function getDocumentManagementParticipantsAction(
  input: unknown
) {
  await requireAdmin();

  const filters = participantFiltersSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_document_management_participants",
    {
      p_search: filters.search,
      ...(filters.stateCode !== "all"
        ? { p_state_code: filters.stateCode.toUpperCase() }
        : {}),
      p_document_filter: filters.documentFilter,
      p_page: filters.page,
      p_page_size: filters.pageSize,
    }
  );

  if (error) throwDatabaseError(error);

  const rows = data ?? [];

  const participants: DocumentManagementParticipant[] =
    rows.map((row) => ({
      id: row.participant_id,
      registrationId: row.registration_id,
      surname: row.surname,
      firstName: row.first_name,
      otherNames: row.other_names ?? "",
      stateId: row.state_code,
      stateUuid: row.state_id,
      stateName: row.state_name,
      schoolName: row.school_name,
      verificationStatus:
        row.verification_status as VerificationStatus,
      passportPhoto: row.passport_photo_document_id
        ? createSupabaseDocumentReference(
            row.passport_photo_document_id
          )
        : "",
      signedFormDocumentId:
        row.signed_form_document_id ?? null,
      exemptionEvidenceCount:
        row.exemption_evidence_count ?? 0,
    }));

  return {
    data: participants,
    total: rows[0]?.total_count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

/**
 * Returns document-management totals for the active edition
 * and the administrator's authorized state jurisdiction.
 */
export async function getDocumentManagementSummaryAction() {
  await requireAdmin();

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_document_management_summary"
  );

  if (error) throwDatabaseError(error);

  const summary = data?.[0];

  const result: DocumentManagementSummary = {
    totalParticipants: summary?.total_participants ?? 0,
    signedFormParticipants:
      summary?.signed_form_participants ?? 0,
    missingSignedFormParticipants:
      summary?.missing_signed_form_participants ?? 0,
    exemptionEvidenceParticipants:
      summary?.exemption_evidence_participants ?? 0,
  };

  return result;
}

/**
 * Returns document metadata and upload history.
 * It does not expose Storage paths or create signed URLs.
 */
export async function getParticipantDocumentHistoryAction(
  input: unknown
) {
  await requireAdmin();

  const filters = historyFiltersSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_participant_document_history",
    {
      ...(filters.participantId
        ? { p_participant_id: filters.participantId }
        : {}),
      p_page: filters.page,
      p_page_size: filters.pageSize,
    }
  );

  if (error) throwDatabaseError(error);

  const rows = data ?? [];

  const documents: ParticipantDocumentHistoryItem[] =
    rows.map((row) => ({
      id: row.document_id,
      participantId: row.participant_id,
      registrationId: row.registration_id,
      type: row.document_type as DocumentType,
      fileName: row.file_name,
      contentType: row.content_type,
      sizeBytes: row.size_bytes,
      uploadedAt: row.uploaded_at,
      uploadedByName: row.uploaded_by_name,
      reference:
        row.is_current && !row.storage_deleted_at
          ? createSupabaseDocumentReference(row.document_id)
          : "",
      isCurrent: row.is_current,
      replacedAt: row.replaced_at,
      storageDeletedAt: row.storage_deleted_at,
    }));

  return {
    data: documents,
    total: rows[0]?.total_count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

/**
 * Loads one participant for direct-link document management.
 * Table RLS and requireStateAccess both enforce state jurisdiction.
 */
export async function getDocumentManagementParticipantAction(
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

  const { data, error } = await supabase
    .from("participants")
    .select(`
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      state_id,
      verification_status,
      schools(name),
      states!inner(code, name, is_active)
    `)
    .eq("id", participantId)
    .eq("edition_id", edition.id)
    .eq("states.is_active", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  if (!data) {
    throw new Error(
      "Participant not found in the active championship edition."
    );
  }

  await requireStateAccess(data.state_id);

  const documentBaseQuery = () =>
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
    { count: evidenceCount, error: evidenceError },
  ] = await Promise.all([
    documentBaseQuery()
      .eq("document_type", "PASSPORT_PHOTO")
      .maybeSingle(),

    documentBaseQuery()
      .eq("document_type", "SIGNED_REGISTRATION_FORM")
      .maybeSingle(),

    supabase
      .from("participant_documents")
      .select("id", { count: "exact", head: true })
      .eq("participant_id", participantId)
      .eq("document_type", "BIOMETRIC_EXEMPTION_EVIDENCE")
      .eq("upload_status", "READY")
      .eq("is_current", true)
      .is("storage_deleted_at", null),
  ]);

  if (photoError) throwDatabaseError(photoError);
  if (signedFormError) throwDatabaseError(signedFormError);
  if (evidenceError) throwDatabaseError(evidenceError);

  return {
    id: data.id,
    registrationId: data.registration_id,
    surname: data.surname,
    firstName: data.first_name,
    otherNames: data.other_names ?? "",
    stateId: data.states.code,
    stateUuid: data.state_id,
    stateName: data.states.name,
    schoolName: data.schools?.name ?? "",
    verificationStatus:
      data.verification_status as VerificationStatus,
    passportPhoto: photo
      ? createSupabaseDocumentReference(photo.id)
      : "",
    signedFormDocumentId: signedForm?.id ?? null,
    exemptionEvidenceCount: evidenceCount ?? 0,
  } satisfies DocumentManagementParticipant;
}
