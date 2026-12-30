import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  championshipSettingsSchema,
  createChampionshipEditionSchema,
  updateChampionshipEditionSchema,
} from "../schemas/championship-settings.schema";

import type {
  ChampionshipSettings,
  ChampionshipEdition,
} from "../types/championship-settings.types";

import {
  getCurrentChampionshipEdition,
} from "../utils/championship-settings.utils";

async function authorizeChampionshipManagement() {
  const admin = await authorizeAction(
    PERMISSIONS.SETTINGS_UPDATE
  );

  if (admin.role !== "SUPER_ADMIN") {
    throw new BulkManagementError(
      "Only super administrators can manage championship settings.",
      "FORBIDDEN"
    );
  }

  return admin;
}

export async function getChampionshipSettings():
  Promise<ChampionshipSettings> {
  await authorizeAction(
    PERMISSIONS.SETTINGS_VIEW
  );

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "get_championship_settings"
  );

  if (error) {
    handleDatabaseError(error);
  }

  return championshipSettingsSchema.parse(data);
}

export async function createChampionshipEdition(
  input: unknown
): Promise<ChampionshipSettings> {
  await authorizeChampionshipManagement();

  const values =
    createChampionshipEditionSchema.parse(input);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "create_championship_edition",
    {
      p_year: values.year,
      p_name: values.name,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return championshipSettingsSchema.parse(data);
}

export async function updateChampionshipEdition(
  input: unknown
): Promise<ChampionshipSettings> {
  await authorizeChampionshipManagement();

  const values =
    updateChampionshipEditionSchema.parse(input);

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "update_championship_edition",
    {
      p_edition_id: values.editionId,
      p_expected_version: values.expectedVersion,
      p_name: values.name,
      p_status: values.status,
      p_registration_enabled:
        values.registrationEnabled,
      p_registration_opens_at:
        values.registrationOpensAt!,
      p_registration_closes_at:
        values.registrationClosesAt!,
      p_make_current: values.makeCurrent,
    }
  );

  if (error) {
    handleDatabaseError(error);
  }

  return championshipSettingsSchema.parse(data);
}

export async function getCurrentChampionship():
  Promise<ChampionshipEdition | null> {
  const settings =
    await getChampionshipSettings();

  return getCurrentChampionshipEdition(
    settings.editions
  );
}