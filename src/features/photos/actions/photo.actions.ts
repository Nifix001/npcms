"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import {
  createSupabaseDocumentReference,
} from "@/features/documents/services/document-reference";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

const photoFiltersSchema = z.object({
  search: z.string().trim().max(100).default(""),
  stateId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]).default("all"),
  photoFilter: z.enum([
    "all",
    "available",
    "missing",
  ]).default("all"),
  page: z.number().int().min(1).max(100000).default(1),
  pageSize: z.number().int().min(1).max(100).default(12),
});

interface PhotoManagementRow {
  id: string;
  registration_id: string;
  surname: string;
  first_name: string;
  other_names: string | null;
  state_id: string;
  schools: {
    name: string;
  } | null;
  states: {
    code: string;
    name: string;
    is_active: boolean;
  } | null;
  participant_documents: Array<{
    id: string;
    document_type: string;
    upload_status: string;
    is_current: boolean;
    storage_deleted_at: string | null;
  }> | null;
}

/**
 * Retrieves a paginated list of current-edition participants
 * and their current passport-photo metadata.
 *
 * State jurisdiction and photo availability are enforced
 * before pagination.
 */
export async function getPhotoManagementParticipantsAction(
  input: unknown
) {
  const admin = await requireAdmin();
  const filters = photoFiltersSchema.parse(input);

  const supabase = await createClient();

  const {
    data: edition,
    error: editionError,
  } = await supabase
    .from("championship_editions")
    .select("id")
    .eq("is_current", true)
    .maybeSingle();

  if (editionError) throwDatabaseError(editionError);

  if (!edition) {
    throw new Error("No active championship edition was found.");
  }

  let stateId = filters.stateId;

  // Never trust the browser to choose a state for a state admin.
  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new Error("State administrator has no assigned state.");
    }

    stateId = admin.stateUuid;
  } else if (stateId !== "all") {
    await requireStateAccess(stateId);
  }

  let query = supabase
    .from("participants")
    .select(`
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      state_id,
      schools (
        name
      ),
      states!inner (
        code,
        name,
        is_active
      ),
      participant_documents (
        id,
        document_type,
        upload_status,
        is_current,
        storage_deleted_at
      )
    `, {
      count: "exact",
    })
    .eq("edition_id", edition.id)
    .is("deleted_at", null)
    .eq("states.is_active", true)
    .eq("participant_documents.document_type", "PASSPORT_PHOTO")
    .eq("participant_documents.upload_status", "READY")
    .eq("participant_documents.is_current", true)
    .is("participant_documents.storage_deleted_at", null);

  if (stateId !== "all") {
    query = query.eq("state_id", stateId);
  }

  if (filters.search) {
    const search = filters.search.replace(
      /[\\%_]/g,
      "\\$&"
    );

    query = query.ilike(
      "search_text",
      `%${search}%`
    );
  }

  if (filters.photoFilter === "available") {
    query = query.not(
      "participant_documents",
      "is",
      null
    );
  } else if (filters.photoFilter === "missing") {
    query = query.is(
      "participant_documents",
      null
    );
  }

  const from = (filters.page - 1) * filters.pageSize;
  const to = from + filters.pageSize - 1;

  const {
    data,
    count,
    error,
  } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) throwDatabaseError(error);

  const rows = (data ?? []) as unknown as PhotoManagementRow[];

  const participants = rows.map((row) => {
    const photo = row.participant_documents?.find(
      (document) =>
        document.document_type === "PASSPORT_PHOTO" &&
        document.upload_status === "READY" &&
        document.is_current &&
        document.storage_deleted_at === null
    );

    return {
      id: row.id,
      registrationId: row.registration_id,
      surname: row.surname,
      firstName: row.first_name,
      otherNames: row.other_names ?? "",
      stateId: row.states?.code ?? "",
      stateUuid: row.state_id,
      stateName: row.states?.name ?? "",
      schoolName: row.schools?.name ?? "",
      passportPhoto: photo
        ? createSupabaseDocumentReference(photo.id)
        : "",
    };
  });

  const total = count ?? 0;

  return {
    data: participants,
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil(total / filters.pageSize),
    editionId: edition.id,
  };
}

/**
 * Returns photo-management totals for the active edition.
 * Counts are independent of the gallery's current filters and page.
 */
export async function getPhotoManagementSummaryAction() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const { data: edition, error: editionError } = await supabase
    .from("championship_editions")
    .select("id")
    .eq("is_current", true)
    .maybeSingle();

  if (editionError) throwDatabaseError(editionError);

  if (!edition) {
    return {
      totalParticipants: 0,
      withPhotos: 0,
      missingPhotos: 0,
    };
  }

  let participantsQuery = supabase
    .from("participants")
    .select("id, states!inner(is_active)", {
      count: "exact",
      head: true,
    })
    .eq("edition_id", edition.id)
    .is("deleted_at", null)
    .eq("states.is_active", true);

  let photosQuery = supabase
    .from("participant_documents")
    .select("id, participants!inner(edition_id, deleted_at)", {
      count: "exact",
      head: true,
    })
    .eq("document_type", "PASSPORT_PHOTO")
    .eq("upload_status", "READY")
    .eq("is_current", true)
    .is("storage_deleted_at", null)
    .eq("participants.edition_id", edition.id)
    .is("participants.deleted_at", null);

  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new Error("State administrator has no assigned state.");
    }

    participantsQuery = participantsQuery.eq(
      "state_id",
      admin.stateUuid
    );

    photosQuery = photosQuery.eq(
      "state_id",
      admin.stateUuid
    );
  }

  const [
    { count: participantCount, error: participantError },
    { count: photoCount, error: photoError },
  ] = await Promise.all([
    participantsQuery,
    photosQuery,
  ]);

  if (participantError) throwDatabaseError(participantError);
  if (photoError) throwDatabaseError(photoError);

  const totalParticipants = participantCount ?? 0;
  const withPhotos = photoCount ?? 0;

  return {
    totalParticipants,
    withPhotos,
    missingPhotos: Math.max(0, totalParticipants - withPhotos),
  };
}

const photoParticipantIdSchema = z.string().uuid();

/**
 * Retrieves one active-edition participant for individual
 * passport-photo management.
 */
export async function getPhotoManagementParticipantAction(
  input: unknown
) {
  await requireAdmin();

  const participantId =
    photoParticipantIdSchema.parse(input);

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
      schools (
        name
      ),
      states!inner (
        code,
        name,
        is_active
      ),
      participant_documents (
        id,
        document_type,
        upload_status,
        is_current,
        storage_deleted_at
      )
    `)
    .eq("id", participantId)
    .eq("edition_id", edition.id)
    .eq("states.is_active", true)
    .eq("participant_documents.document_type", "PASSPORT_PHOTO")
    .eq("participant_documents.upload_status", "READY")
    .eq("participant_documents.is_current", true)
    .is("participant_documents.storage_deleted_at", null)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  if (!data) {
    throw new Error("Participant not found in the active championship edition.");
  }

  await requireStateAccess(data.state_id);

  const photo = data.participant_documents?.find(
    (document) =>
      document.document_type === "PASSPORT_PHOTO" &&
      document.upload_status === "READY" &&
      document.is_current &&
      document.storage_deleted_at === null
  );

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
    passportPhoto: photo
      ? createSupabaseDocumentReference(photo.id)
      : "",
  };
}

const bulkPhotoRegistrationIdsSchema = z.array(
  z.string().trim().min(1).max(100)
).min(1).max(100);

/**
 * Resolves ZIP registration IDs against active participants
 * visible to the authenticated administrator.
 */
export async function getPhotoManagementParticipantsByRegistrationIdsAction(
  input: unknown
) {
  const admin = await requireAdmin();

  const registrationIds =
    bulkPhotoRegistrationIdsSchema.parse(input);

  const normalizedIds = [
    ...new Set(registrationIds.map((id) => id.toUpperCase())),
  ];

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

  let query = supabase
    .from("participants")
    .select(`
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      state_id,
      schools (
        name
      ),
      states!inner (
        code,
        name,
        is_active
      ),
      participant_documents (
        id,
        document_type,
        upload_status,
        is_current,
        storage_deleted_at
      )
    `)
    .eq("edition_id", edition.id)
    .in("registration_id", normalizedIds)
    .eq("states.is_active", true)
    .is("deleted_at", null)
    .eq("participant_documents.document_type", "PASSPORT_PHOTO")
    .eq("participant_documents.upload_status", "READY")
    .eq("participant_documents.is_current", true)
    .is("participant_documents.storage_deleted_at", null);

  if (admin.role === "STATE_ADMIN") {
    if (!admin.stateUuid) {
      throw new Error("State administrator has no assigned state.");
    }

    query = query.eq("state_id", admin.stateUuid);
  }

  const { data, error } = await query;

  if (error) throwDatabaseError(error);

  return (data ?? []).map((participant) => {
    const photo = participant.participant_documents?.find(
      (document) =>
        document.document_type === "PASSPORT_PHOTO" &&
        document.upload_status === "READY" &&
        document.is_current &&
        document.storage_deleted_at === null
    );

    return {
      id: participant.id,
      registrationId: participant.registration_id,
      surname: participant.surname,
      firstName: participant.first_name,
      otherNames: participant.other_names ?? "",
      stateId: participant.states.code,
      schoolName: participant.schools?.name ?? "",
      passportPhoto: photo
        ? createSupabaseDocumentReference(photo.id)
        : "",
      deletedAt: null,
    };
  });
}
