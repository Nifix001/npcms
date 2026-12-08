"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { Json } from "@/types/database.types";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

import {
  participantDatabaseSchema,
  participantUpdateDatabaseSchema,
  type ParticipantDatabaseInput,
  type ParticipantUpdateDatabaseInput,
} from "../schemas/participant-database.schema";

// function buildPayload(values: ParticipantDatabaseInput) {
//   return {
//     personal: {
//       surname: values.surname,
//       firstName: values.firstName,
//       otherNames: values.otherNames,
//       nickname: values.nickname,
//       dateOfBirth: values.dateOfBirth,
//       gender: values.gender,
//       nationality: values.nationality,
//       placeOfBirth: values.placeOfBirth,
//       email: values.email,
//       phone: values.phone,
//       admissionNumber: values.admissionNumber,
//       yearAdmitted: values.yearAdmitted,
//       hobbies: values.hobbies,
//     },

//     sports: {
//       height: values.height,
//       weight: values.weight,
//       shoeSize: values.shoeSize,
//       shirtSize: values.shirtSize,
//       position: values.position,
//       jerseyNumber: values.jerseyNumber,
//     },
//   };
// }

function buildPayload(
  values:
    | ParticipantDatabaseInput
    | ParticipantUpdateDatabaseInput
) {
  return {
    personal: {
      surname: values.surname,
      firstName: values.firstName,
      otherNames: values.otherNames,
      nickname: values.nickname,

      dateOfBirth: values.dateOfBirth,
      gender: values.gender,

      nationality: values.nationality,
      placeOfBirth: values.placeOfBirth,

      // NIN goes directly to the protected registration RPC.
      nin: values.nin,

      email: values.email,
      phone: values.phone,

      admissionNumber: values.admissionNumber,
      yearAdmitted: values.yearAdmitted,
      hobbies: values.hobbies,
    },

    sports: {
      measurements: {
        height: values.height,
        weight: values.weight,
        shoeSize: values.shoeSize,
        shirtSize: values.shirtSize,
      },

      entries: values.sportEntries.map((entry) => ({
        sportId: entry.sportId,
        eventId: entry.eventId,
        attributes: (entry.attributes ?? {}) as Json,
      })),
    },
  };
}


function refreshOperationalPages() {
  revalidatePath("/participants");
  revalidatePath("/schools");
  revalidatePath("/states");
  revalidatePath("/dashboard");
}

export async function createParticipantAction(
  input: unknown
) {
  await requireAdmin();

  const values =
    participantDatabaseSchema.parse(input);

  await requireStateAccess(values.stateId);

  const supabase = await createClient();

  const payload = buildPayload(values);

  const { data, error } = await supabase.rpc(
    "register_participant",
    {
      p_edition_id: values.editionId,
      p_state_id: values.stateId,
      p_school_id: values.schoolId,
      p_personal: payload.personal,
      p_sports: payload.sports,
    }
  );

  if (error) throwDatabaseError(error);

  refreshOperationalPages();

  return data;
}

export async function getParticipantAction(id: string) {
  await requireAdmin();

  const participantId = z.string().uuid().parse(id);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("participants")
    .select(`
      *,
      schools (
        id,
        name,
        address,
        school_code
      ),
      states (
        id,
        code,
        name
      ),
      championship_editions (
        id,
        year,
        name
      ),
      participant_sports (*)
    `)
    .eq("id", participantId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);

  return data;
}

export async function updateParticipantAction(
  id: string,
  input: unknown
) {
  await requireAdmin();

  const participantId = z.string().uuid().parse(id);

  // const values =
  //   participantDatabaseSchema.parse(input);

  const values = participantUpdateDatabaseSchema.parse(input);

  const existing =
    await getParticipantAction(participantId);

  if (!existing) {
    throw new Error("Participant unavailable.");
  }

  await requireStateAccess(existing.state_id);

  if (
    existing.state_id !== values.stateId ||
    existing.edition_id !== values.editionId
  ) {
    throw new Error(
      "State and championship edition cannot be changed."
    );
  }

  const supabase = await createClient();

  const payload = buildPayload(values);

  const { data, error } = await supabase.rpc(
    "update_participant",
    {
      p_participant_id: participantId,
      p_school_id: values.schoolId,
      p_personal: payload.personal,
      p_sports: payload.sports,
    }
  );

  if (error) throwDatabaseError(error);

  refreshOperationalPages();

  revalidatePath(`/participants/${participantId}`);

  return data;
}

export async function archiveParticipantAction(
  id: string
) {
  await requireAdmin();

  const participantId = z.string().uuid().parse(id);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "archive_participant",
    {
      p_participant_id: participantId,
    }
  );

  if (error) throwDatabaseError(error);

  refreshOperationalPages();

  return data;
}

export async function getCurrentEditionAction() {
  await requireAdmin();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("championship_editions")
    .select("*")
    .eq("is_current", true)
    .single();

  if (error) throwDatabaseError(error);

  return data;
}

const participantFiltersSchema = z.object({
  editionId: z.string().uuid(),

  stateId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]).default("all"),

  schoolId: z.union([
    z.literal("all"),
    z.string().uuid(),
  ]).default("all"),

  verificationStatus: z.enum([
    "all",
    "PENDING",
    "VERIFIED",
    "REJECTED",
    "CORRECTION_REQUIRED",
  ]).default("all"),

  biometricStatus: z.enum([
    "all",
    "NOT_ENROLLED",
    "PARTIALLY_ENROLLED",
    "ENROLLED",
    "CAPTURE_FAILED",
    "REVIEW_REQUIRED",
    "EXEMPTION_PENDING",
    "EXEMPTED",
  ]).default("all"),

  search: z.string().trim().max(100).default(""),

  page: z.number().int().min(1).max(100000).default(1),

  pageSize: z.number().int().min(1).max(100).default(10),
});

export async function getParticipantsAction(
  input: unknown
) {
  await requireAdmin();

  const filters =
    participantFiltersSchema.parse(input);

  const supabase = await createClient();

  let query = supabase
    .from("participants")
    .select(`
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      state_id,
      school_id,
      edition_id,
      verification_status,
      biometric_status,
      created_at,
      schools (
        id,
        name
      ),
      states (
        id,
        code,
        name
      )
    `, {
      count: "exact",
    })
    .eq("edition_id", filters.editionId)
    .is("deleted_at", null);

  if (filters.stateId !== "all") {
    await requireStateAccess(filters.stateId);

    query = query.eq(
      "state_id",
      filters.stateId
    );
  }

  if (filters.schoolId !== "all") {
    query = query.eq(
      "school_id",
      filters.schoolId
    );
  }

  if (filters.verificationStatus !== "all") {
    query = query.eq(
      "verification_status",
      filters.verificationStatus
    );
  }

  if (filters.biometricStatus !== "all") {
    query = query.eq(
      "biometric_status",
      filters.biometricStatus
    );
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

  const from =
    (filters.page - 1) * filters.pageSize;

  const to = from + filters.pageSize - 1;

  const { data, count, error } = await query
    .order("created_at", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    })
    .range(from, to);

  if (error) throwDatabaseError(error);

  return {
    data: data ?? [],
    total: count ?? 0,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil(
      (count ?? 0) / filters.pageSize
    ),
  };
}

export async function getSportsCatalogAction(
  editionId: string
) {
  await requireAdmin();

  const id = z.string().uuid().parse(editionId);

  const supabase = await createClient();

  const [sportsResult, eventsResult] = await Promise.all([
    supabase
      .from("sports")
      .select(`
        id,
        code,
        name,
        description,
        sport_format,
        registration_fields
      `)
      .eq("is_active", true)
      .order("name"),

    supabase
      .from("championship_events")
      .select(`
        id,
        sport_id,
        name,
        discipline,
        gender_category,
        registration_fields
      `)
      .eq("edition_id", id)
      .eq("is_active", true)
      .order("name"),
  ]);

  if (sportsResult.error) {
    throwDatabaseError(sportsResult.error);
  }

  if (eventsResult.error) {
    throwDatabaseError(eventsResult.error);
  }

  return {
    sports: sportsResult.data ?? [],
    events: eventsResult.data ?? [],
  };
}