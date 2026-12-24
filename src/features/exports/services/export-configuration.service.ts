import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  exportConfigurationSchema,
  exportDependentOptionsSchema,
} from "../schemas/export-configuration.schema";

import type {
  ExportConfigurationOptions,
  ExportDependentOptions,
  ExportOption,
  ExportEventOption,
} from "../types/export-configuration.types";

const PAGE_SIZE = 500;

const MAX_REFERENCE_RECORDS = 20000;


async function authorizeExportScope(
  stateId: string | null
) {
  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  if (stateId) {
    await authorizeStateAction(
      PERMISSIONS.EXPORTS_CREATE,
      stateId
    );
  } else if (
    admin.role !== "SUPER_ADMIN" &&
    admin.role !== "NATIONAL_ADMIN"
  ) {
    throw new BulkManagementError(
      "National export access denied.",
      "FORBIDDEN"
    );
  }

  return admin;
}


export async function getExportConfigurationOptions():
  Promise<ExportConfigurationOptions> {
  const admin = await authorizeAction(
    PERMISSIONS.EXPORTS_CREATE
  );

  const supabase = await createClient();

  const canExportNationally =
    admin.role === "SUPER_ADMIN" ||
    admin.role === "NATIONAL_ADMIN";

  let stateQuery = supabase
    .from("states")
    .select("id,name")
    .eq("is_active", true)
    .order("name");

  if (!canExportNationally) {
    if (!admin.stateUuid) {
      throw new BulkManagementError(
        "No assigned state is available.",
        "FORBIDDEN"
      );
    }

    stateQuery = stateQuery.eq(
      "id",
      admin.stateUuid
    );
  }

  const [
    editionsResult,
    statesResult,
    sportsResult,
  ] = await Promise.all([
    supabase
      .from("championship_editions")
      .select("id,name,year,is_current")
      .order("year", {
        ascending: false,
      }),

    stateQuery,

    supabase
      .from("sports")
      .select("id,name")
      .order("name"),
  ]);

  if (editionsResult.error) {
    handleDatabaseError(
      editionsResult.error
    );
  }

  if (statesResult.error) {
    handleDatabaseError(
      statesResult.error
    );
  }

  if (sportsResult.error) {
    handleDatabaseError(
      sportsResult.error
    );
  }

  return {
    editions:
      (editionsResult.data ?? []).map(
        (edition) => ({
          id: edition.id,

          label:
            `${edition.name} (${edition.year})`,

          isCurrent:
            edition.is_current,
        })
      ),

    states:
      (statesResult.data ?? []).map(
        (state) => ({
          id: state.id,

          label: state.name,
        })
      ),

    sports:
      (sportsResult.data ?? []).map(
        (sport) => ({
          id: sport.id,

          label: sport.name,
        })
      ),

    assignedStateId:
      canExportNationally
        ? null
        : (admin.stateUuid ?? null),

    canExportNationally,
  };
}


export async function getExportDependentOptions(
  input: unknown
): Promise<ExportDependentOptions> {
  const payload =
    exportDependentOptionsSchema.parse(
      input
    );

  await authorizeExportScope(
    payload.stateId
  );

  const supabase =
    await createClient();

  const {
    data: edition,
    error: editionError,
  } = await supabase
    .from("championship_editions")
    .select("id")
    .eq("id", payload.editionId)
    .maybeSingle();

  if (editionError) {
    handleDatabaseError(
      editionError
    );
  }

  if (!edition) {
    throw new BulkManagementError(
      "Championship edition unavailable.",
      "NOT_FOUND"
    );
  }

  const schools: ExportOption[] = [];

  const events: ExportEventOption[] = [];

  if (payload.stateId) {
    for (
      let offset = 0;
      ;
      offset += PAGE_SIZE
    ) {
      const { data, error } =
        await supabase
          .from("schools")
          .select("id,name,school_code")
          .eq(
            "state_id",
            payload.stateId
          )
          .is("deleted_at", null)
          .order("name")
          .order("id")
          .range(
            offset,
            offset + PAGE_SIZE - 1
          );

      if (error) {
        handleDatabaseError(error);
      }

      const records = data ?? [];

      schools.push(
        ...records.map(
          (school) => ({
            id: school.id,

            label:
              `${school.name} (${school.school_code})`,
          })
        )
      );

      if (
        schools.length >
        MAX_REFERENCE_RECORDS
      ) {
        throw new BulkManagementError(
          "Too many schools to load. Search-based selection is required.",
          "VALIDATION_ERROR"
        );
      }

      if (
        records.length < PAGE_SIZE
      ) {
        break;
      }
    }
  }

  if (payload.sportId) {
    for (
      let offset = 0;
      ;
      offset += PAGE_SIZE
    ) {
      const { data, error } =
        await supabase
          .from("championship_events")
          .select(`
            id,
            name,
            event_code,
            sport_id,
            edition_id
          `)
          .eq(
            "edition_id",
            payload.editionId
          )
          .eq(
            "sport_id",
            payload.sportId
          )
          .order("name")
          .order("id")
          .range(
            offset,
            offset + PAGE_SIZE - 1
          );

      if (error) {
        handleDatabaseError(error);
      }

      const records = data ?? [];

      events.push(
        ...records.map(
          (event) => ({
            id: event.id,

            label:
              `${event.name} (${event.event_code})`,

            sportId: event.sport_id,

            editionId: event.edition_id,
          })
        )
      );

      if (
        events.length >
        MAX_REFERENCE_RECORDS
      ) {
        throw new BulkManagementError(
          "Too many championship events.",
          "VALIDATION_ERROR"
        );
      }

      if (
        records.length < PAGE_SIZE
      ) {
        break;
      }
    }
  }

  return {
    schools,
    events,
  };
}


export async function validateExportConfiguration(
  input: unknown
) {
  const configuration =
    exportConfigurationSchema.parse(
      input
    );

  await authorizeExportScope(
    configuration.stateId
  );

  const supabase =
    await createClient();

  const {
    data: edition,
    error: editionError,
  } = await supabase
    .from("championship_editions")
    .select("id")
    .eq(
      "id",
      configuration.editionId
    )
    .maybeSingle();

  if (editionError) {
    handleDatabaseError(
      editionError
    );
  }

  if (!edition) {
    throw new BulkManagementError(
      "Championship edition unavailable.",
      "NOT_FOUND"
    );
  }

  const { filters } =
    configuration;

  if (filters.schoolId) {
    const { data, error } =
      await supabase
        .from("schools")
        .select("id")
        .eq("id", filters.schoolId)
        .eq(
          "state_id",
          configuration.stateId!
        )
        .is("deleted_at", null)
        .maybeSingle();

    if (error) {
      handleDatabaseError(error);
    }

    if (!data) {
      throw new BulkManagementError(
        "School unavailable in selected state.",
        "VALIDATION_ERROR"
      );
    }
  }

  if (filters.sportId) {
    const { data, error } =
      await supabase
        .from("sports")
        .select("id")
        .eq("id", filters.sportId)
        .maybeSingle();

    if (error) {
      handleDatabaseError(error);
    }

    if (!data) {
      throw new BulkManagementError(
        "Selected sport is unavailable.",
        "VALIDATION_ERROR"
      );
    }
  }

  if (filters.eventId) {
    const { data, error } =
      await supabase
        .from("championship_events")
        .select("id")
        .eq("id", filters.eventId)
        .eq(
          "sport_id",
          filters.sportId!
        )
        .eq(
          "edition_id",
          configuration.editionId
        )
        .maybeSingle();

    if (error) {
      handleDatabaseError(error);
    }

    if (!data) {
      throw new BulkManagementError(
        "Event does not belong to the selected sport and edition.",
        "VALIDATION_ERROR"
      );
    }
  }

  return configuration;
}