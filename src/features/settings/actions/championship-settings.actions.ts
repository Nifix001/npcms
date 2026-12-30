"use server";

import { revalidatePath } from "next/cache";

import {
  getChampionshipSettings,
  createChampionshipEdition,
  updateChampionshipEdition,
} from "../services/championship-settings.service";

import {
  handleBulkActionError,
} from "@/features/bulk-management/utils/bulk-management-error";

import type {
  BulkActionResult,
} from "@/features/bulk-management/types/bulk-management.types";

import type {
  ChampionshipSettings,
} from "../types/championship-settings.types";

function revalidateChampionshipPages() {
  try {
    revalidatePath("/", "layout");
  } catch {
    console.error(
      "Championship settings cache revalidation failed."
    );
  }
}

export async function getChampionshipSettingsAction():
  Promise<BulkActionResult<ChampionshipSettings>> {
  try {
    const data = await getChampionshipSettings();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<ChampionshipSettings>(
      error
    );
  }
}

export async function createChampionshipEditionAction(
  input: unknown
): Promise<BulkActionResult<ChampionshipSettings>> {
  try {
    const data =
      await createChampionshipEdition(input);

    revalidateChampionshipPages();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<ChampionshipSettings>(
      error
    );
  }
}

export async function updateChampionshipEditionAction(
  input: unknown
): Promise<BulkActionResult<ChampionshipSettings>> {
  try {
    const data =
      await updateChampionshipEdition(input);

    revalidateChampionshipPages();

    return {
      success: true,
      data,
    };
  } catch (error) {
    return handleBulkActionError<ChampionshipSettings>(
      error
    );
  }
}