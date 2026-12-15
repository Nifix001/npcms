
import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  authorizeStateAction,
} from "@/features/authorization/services/authorization.service";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  getBulkJobOptions,
} from "@/features/bulk-management/services/bulk-job-options.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  registrationTemplateInputSchema,
} from "../schemas/registration-template.schema";

import {
  MAX_IMPORT_ROWS,
  MAX_IMPORT_FILE_SIZE,
} from "../constants/import-columns";

import type {
  TemplateReferenceData,
  TemplateSchool,
  TemplateSport,
  TemplateEvent,
} from "../types/registration-template.types";

const TEMPLATE_VERSION = "2.0";

const REFERENCE_PAGE_SIZE = 500;

export async function getTemplateReferenceData(
  input: unknown
): Promise<TemplateReferenceData> {
  const values =
    registrationTemplateInputSchema.parse(input);

  await authorizeStateAction(
    PERMISSIONS.IMPORTS_CREATE,
    values.stateId
  );

  const options = await getBulkJobOptions("imports");

  const state = options.states.find(
    (item) => item.id === values.stateId
  );

  if (!state) {
    throw new BulkManagementError(
      "The selected state is unavailable.",
      "FORBIDDEN"
    );
  }

  const edition = options.editions.find(
    (item) => item.id === values.editionId
  );

  if (!edition) {
    throw new BulkManagementError(
      "The championship edition is unavailable.",
      "NOT_FOUND"
    );
  }

  if (!edition.isCurrent) {
    throw new BulkManagementError(
      "Registration templates are only available for the current championship edition.",
      "CONFLICT"
    );
  }

  const supabase = await createClient();

  async function loadSchools(): Promise<TemplateSchool[]> {
    const schools: TemplateSchool[] = [];

    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("schools")
        .select(`
          id,
          state_id,
          school_code,
          name,
          lga
        `)
        .eq("state_id", values.stateId)
        .is("deleted_at", null)
        .order("name")
        .order("id")
        .range(
          offset,
          offset + REFERENCE_PAGE_SIZE - 1
        );

      if (error) {
        handleDatabaseError(error);
      }

      const rows = data ?? [];

      schools.push(
        ...rows.map((school) => ({
          id: school.id,
          stateId: school.state_id,
          code: school.school_code,
          name: school.name,
          lga: school.lga,
        }))
      );

      if (rows.length < REFERENCE_PAGE_SIZE) {
        break;
      }

      offset += REFERENCE_PAGE_SIZE;
    }

    return schools;
  }

  async function loadSports(): Promise<TemplateSport[]> {
    const sports: TemplateSport[] = [];

    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("sports")
        .select(`
          id,
          code,
          name,
          sport_format,
          registration_fields
        `)
        .eq("is_active", true)
        .order("name")
        .order("id")
        .range(
          offset,
          offset + REFERENCE_PAGE_SIZE - 1
        );

      if (error) {
        handleDatabaseError(error);
      }

      const rows = data ?? [];

      sports.push(
        ...rows.map((sport) => ({
          id: sport.id,
          code: sport.code,
          name: sport.name,
          format: sport.sport_format,
          registrationFields:
            sport.registration_fields,
        }))
      );

      if (rows.length < REFERENCE_PAGE_SIZE) {
        break;
      }

      offset += REFERENCE_PAGE_SIZE;
    }

    return sports;
  }

  async function loadEvents(): Promise<TemplateEvent[]> {
    const events: TemplateEvent[] = [];

    let offset = 0;

    while (true) {
      const { data, error } = await supabase
        .from("championship_events")
        .select(`
          id,
          edition_id,
          sport_id,
          event_code,
          name,
          discipline,
          age_category,
          gender_category,
          registration_fields
        `)
        .eq("edition_id", values.editionId)
        .eq("is_active", true)
        .order("name")
        .order("id")
        .range(
          offset,
          offset + REFERENCE_PAGE_SIZE - 1
        );

      if (error) {
        handleDatabaseError(error);
      }

      const rows = data ?? [];

      events.push(
        ...rows.map((event) => ({
          id: event.id,
          editionId: event.edition_id,
          sportId: event.sport_id,
          code: event.event_code,
          name: event.name,
          discipline: event.discipline,
          ageCategory: event.age_category,
          genderCategory: event.gender_category,
          registrationFields:
            event.registration_fields,
        }))
      );

      if (rows.length < REFERENCE_PAGE_SIZE) {
        break;
      }

      offset += REFERENCE_PAGE_SIZE;
    }

    return events;
  }

  const [schools, sports, editionEvents] =
    await Promise.all([
      loadSchools(),
      loadSports(),
      loadEvents(),
    ]);

  if (schools.length === 0) {
    throw new BulkManagementError(
      "No registered schools are available in the selected state. Register a school before downloading the template.",
      "CONFLICT"
    );
  }

  if (sports.length === 0) {
    throw new BulkManagementError(
      "No active sports are available for registration.",
      "CONFLICT"
    );
  }

  const activeSportIds = new Set(
    sports.map((sport) => sport.id)
  );

  const events = editionEvents.filter(
    (event) => activeSportIds.has(event.sportId)
  );

  return {
    templateVersion: TEMPLATE_VERSION,
    generatedAt: new Date().toISOString(),

    state,
    edition,

    schools,
    sports,
    events,

    referenceValues: {
      genders: ["MALE", "FEMALE"],
      shirtSizes: [
        "XS",
        "S",
        "M",
        "L",
        "XL",
        "XXL",
      ],
    },

    limits: {
      maxParticipants: MAX_IMPORT_ROWS,
      maxFileSize: MAX_IMPORT_FILE_SIZE,
    },
  };
}
