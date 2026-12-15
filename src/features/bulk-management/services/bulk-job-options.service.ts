
import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getStatesAction,
} from "@/features/states/actions/state.actions";

import {
  throwDatabaseError,
} from "@/lib/database/database-error";

import type {
  BulkEditionOption,
  BulkJobOptions,
  BulkStateOption,
} from "../types/bulk-job-options.types";

type BulkOptionsScope = "imports" | "photos";

export const getBulkJobOptions = cache(
  async (
    scope: BulkOptionsScope
  ): Promise<BulkJobOptions> => {
    const permission =
      scope === "imports"
        ? PERMISSIONS.IMPORTS_VIEW
        : PERMISSIONS.PHOTOS_VIEW;

    const admin = await authorizeAction(permission);

    const supabase = await createClient();

    const [stateRows, editionResult] =
      await Promise.all([
        getStatesAction(),

        supabase
          .from("championship_editions")
          .select(`
            id,
            name,
            year,
            status,
            is_current,
            registration_opens_at,
            registration_closes_at
          `)
          .order("year", {
            ascending: false,
          })
          .order("name"),
      ]);

    if (editionResult.error) {
      throwDatabaseError(editionResult.error);
    }

    const allowedStates = (stateRows ?? []).filter(
      (state) =>
        admin.role !== "STATE_ADMIN" ||
        state.id === admin.stateUuid
    );

    const states: BulkStateOption[] =
      allowedStates.map((state) => ({
        id: state.id,
        code: state.code,
        label: state.name,
      }));

    const editions: BulkEditionOption[] =
      (editionResult.data ?? []).map((edition) => ({
        id: edition.id,
        label: edition.name,
        year: edition.year,
        status: edition.status,
        isCurrent: edition.is_current,
        registrationOpensAt:
          edition.registration_opens_at,
        registrationClosesAt:
          edition.registration_closes_at,
      }));

    const currentEdition =
      editions.find((edition) => edition.isCurrent) ??
      null;

    return {
      states,
      editions,
      currentEdition,
    };
  }
);
