"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { Json } from "@/types/database.types";

import { createClient } from "@/lib/supabase/server";

import {
  requireAdmin,
  requireStateAccess,
} from "@/features/auth/services/auth.service";

import type { ParticipantFormValues } from "../schemas/participant.schema";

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

// export async function getParticipantAction(id: string) {
//   await requireAdmin();

//   const participantId = z.string().uuid().parse(id);
//   const supabase = await createClient();

//   const { data, error } = await supabase
//     .from("participants")
//     .select(`
//       *,
//       schools (
//         id,
//         name,
//         address,
//         school_code
//       ),
//       states (
//         id,
//         code,
//         name
//       ),
//       championship_editions (
//         id,
//         year,
//         name
//       ),
//       participant_sports (*)
//     `)
//     .eq("id", participantId)
//     .is("deleted_at", null)
//     .maybeSingle();

//   if (error) throwDatabaseError(error);

//   return data;
// }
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
      )
    `)
    .eq("id", participantId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throwDatabaseError(error);
  if (!data) return null;

  await requireStateAccess(data.state_id);

  const [
    { data: measurement, error: measurementError },
    { data: entries, error: entriesError },
    { data: ninLast4, error: ninError },
  ] = await Promise.all([
    supabase
      .from("participant_measurements")
      .select("*")
      .eq("participant_id", participantId)
      .maybeSingle(),

    supabase
      .from("participant_sport_entries")
      .select("*")
      .eq("participant_id", participantId),

    supabase.rpc("get_participant_nin_last4", {
      p_participant_id: participantId,
    }),
  ]);

  if (measurementError) throwDatabaseError(measurementError);
  if (entriesError) throwDatabaseError(entriesError);
  if (ninError) throwDatabaseError(ninError);

  const sportIds = [
    ...new Set((entries ?? []).map((entry) => entry.sport_id)),
  ];

  const eventIds = [
    ...new Set(
      (entries ?? [])
        .map((entry) => entry.event_id)
        .filter((eventId): eventId is string => Boolean(eventId))
    ),
  ];

  const sportMap = new Map<
    string,
    { name: string; code: string }
  >();

  const eventMap = new Map<
    string,
    { name: string; discipline: string | null }
  >();

  if (sportIds.length > 0) {
    const { data: sports, error: sportsError } = await supabase
      .from("sports")
      .select("id, name, code")
      .in("id", sportIds);

    if (sportsError) throwDatabaseError(sportsError);

    for (const sport of sports ?? []) {
      sportMap.set(sport.id, {
        name: sport.name,
        code: sport.code,
      });
    }
  }

  if (eventIds.length > 0) {
    const { data: events, error: eventsError } = await supabase
      .from("championship_events")
      .select("id, name, discipline")
      .in("id", eventIds);

    if (eventsError) throwDatabaseError(eventsError);

    for (const event of events ?? []) {
      eventMap.set(event.id, {
        name: event.name,
        discipline: event.discipline,
      });
    }
  }

  const sportEntries = (entries ?? []).map((entry) => {
    const sport = sportMap.get(entry.sport_id);

    const event = entry.event_id
      ? eventMap.get(entry.event_id)
      : undefined;

    const rawAttributes = entry.registration_attributes;

    const attributes: Record<string, unknown> =
      rawAttributes !== null &&
      typeof rawAttributes === "object" &&
      !Array.isArray(rawAttributes)
        ? (rawAttributes as Record<string, unknown>)
        : {};

    return {
      id: entry.id,
      sportId: entry.sport_id,
      sportName: sport?.name ?? "Unknown sport",
      sportCode: sport?.code ?? "",
      eventId: entry.event_id,
      eventName: event?.name ?? "",
      discipline: event?.discipline ?? "",
      attributes,
    };
  });
  return {
    ...data,

    // Frontend-compatible fields.
    registrationId: data.registration_id,
    edition: data.championship_editions?.year ?? 0,
    stateId: data.state_id,
    stateName: data.states?.name ?? "",
    schoolId: data.school_id,
    schoolName: data.schools?.name ?? "",
    schoolAddress: data.schools?.address ?? "",
    editionId: data.edition_id,

    firstName: data.first_name,
    otherNames: data.other_names ?? "",
    dateOfBirth: data.date_of_birth,
    placeOfBirth: data.place_of_birth,
    admissionNumber: data.admission_number,
    yearAdmitted: String(data.year_admitted),

    verificationStatus: data.verification_status,
    verificationRemarks: data.verification_remarks ?? "",
    verifiedAt: data.verified_at,
    verifiedBy: data.verified_by,
    createdAt: data.created_at,
    createdBy: data.created_by,
    updatedAt: data.updated_at,
    deletedAt: data.deleted_at,

    email: data.email ?? "",
    phone: data.phone ?? "",
    nickname: data.nickname ?? "",
    hobbies: data.hobbies ?? "",

    // NIN is intentionally not retrieved or exposed here.
    nin: "",
    ninLast4: ninLast4 ?? null,

    // These legacy fields are not participant-table columns.
    passportPhoto: "",
    signedForm: "",

    height: measurement?.height_cm == null
      ? ""
      : String(measurement.height_cm),
    weight: measurement?.weight_kg == null
      ? ""
      : String(measurement.weight_kg),
    shoeSize: measurement?.shoe_size ?? "",
    // shirtSize: measurement?.shirt_size ?? "",
    shirtSize: (
      measurement?.shirt_size ?? ""
    ) as ParticipantFormValues["shirtSize"],

    sportEntries,

    // Biometric evidence is not returned by this participant query.
    biometrics: {
      leftThumb: false,
      rightThumb: false,
      exemptionReason: "",
      exemptionEvidence: "",
      exemptionApproved: false,
    },
    biometricStatus: data.biometric_status,
  };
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