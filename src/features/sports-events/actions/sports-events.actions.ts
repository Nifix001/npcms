
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";

import type { Json } from "@/types/database.types";

import { createClient } from "@/lib/supabase/server";
import { throwDatabaseError } from "@/lib/database/database-error";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  createSportSchema,
  updateSportSchema,
  createEventSchema,
  updateEventSchema,
} from "../schemas/sports-events.schema";

function refreshSportsPages() {
  revalidatePath("/sports-events");
  revalidatePath("/participants");
}

export async function getSportsEventsManagementAction(
  editionId?: string
) {
  await authorizeAction(PERMISSIONS.SPORTS_VIEW);

  const selectedEditionId =
    editionId === undefined
      ? undefined
      : z.string().uuid().parse(editionId);

  const supabase = await createClient();

  const eventsQuery = selectedEditionId
    ? supabase
        .from("championship_events")
        .select("*")
        .eq("edition_id", selectedEditionId)
        .order("name")
    : supabase
        .from("championship_events")
        .select("*")
        .order("name");

  const [sportsResult, eventsResult, editionsResult] =
    await Promise.all([
      supabase
        .from("sports")
        .select("*")
        .order("name"),

      eventsQuery,

      supabase
        .from("championship_editions")
        .select("id, name, year, is_current, status")
        .order("year", { ascending: false }),
    ]);

  if (sportsResult.error) {
    throwDatabaseError(sportsResult.error);
  }

  if (eventsResult.error) {
    throwDatabaseError(eventsResult.error);
  }

  if (editionsResult.error) {
    throwDatabaseError(editionsResult.error);
  }

  return {
    sports: sportsResult.data ?? [],
    events: eventsResult.data ?? [],
    editions: editionsResult.data ?? [],
  };
}

export async function createSportAction(input: unknown) {
  await authorizeAction(PERMISSIONS.SPORTS_MANAGE);

  const values = createSportSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_create_sport",
    {
      p_code: values.code,
      p_name: values.name,
      p_description: values.description,
      p_sport_format: values.sportFormat,
      p_registration_fields:
        values.registrationFields as Json,
    }
  );

  if (error) throwDatabaseError(error);

  refreshSportsPages();

  return data;
}

export async function updateSportAction(input: unknown) {
  await authorizeAction(PERMISSIONS.SPORTS_MANAGE);

  const values = updateSportSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_update_sport",
    {
      p_sport_id: values.sportId,
      p_code: values.code,
      p_name: values.name,
      p_description: values.description,
      p_sport_format: values.sportFormat,
      p_registration_fields:
        values.registrationFields as Json,
      p_is_active: values.isActive,
    }
  );

  if (error) throwDatabaseError(error);

  refreshSportsPages();

  return data;
}

export async function createChampionshipEventAction(
  input: unknown
) {
  await authorizeAction(
    PERMISSIONS.CHAMPIONSHIP_EVENTS_MANAGE
  );

  const values = createEventSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_create_championship_event",
    {
      p_edition_id: values.editionId,
      p_sport_id: values.sportId,
      p_event_code: values.eventCode,
      p_name: values.name,
      p_discipline: values.discipline,
      p_age_category: values.ageCategory,
      p_gender_category: values.genderCategory,
      p_registration_fields:
        values.registrationFields as Json,
    }
  );

  if (error) throwDatabaseError(error);

  refreshSportsPages();

  return data;
}

export async function updateChampionshipEventAction(
  input: unknown
) {
  await authorizeAction(
    PERMISSIONS.CHAMPIONSHIP_EVENTS_MANAGE
  );

  const values = updateEventSchema.parse(input);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "admin_update_championship_event",
    {
      p_event_id: values.eventId,
      p_event_code: values.eventCode,
      p_name: values.name,
      p_discipline: values.discipline,
      p_age_category: values.ageCategory,
      p_gender_category: values.genderCategory,
      p_registration_fields:
        values.registrationFields as Json,
      p_is_active: values.isActive,
    }
  );

  if (error) throwDatabaseError(error);

  refreshSportsPages();

  return data;
}
