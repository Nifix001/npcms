import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  authorizeAction,
} from "@/features/authorization/services/authorization.service";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  validateExportConfiguration,
} from "./export-configuration.service";

import {
  PARTICIPANT_EXPORT_LIMITS,
} from "../constants/participant-export.constants";

import type {
  ParticipantExportRequest,
  ParticipantExportDataset,
  ParticipantExportRow,
  ParticipantSportExportRow,
} from "../types/participant-export.types";

import {
  formatExportStatus,
  formatNigeriaDateTime,
} from "../utils/spreadsheet-safety";

import type {
  Database,
} from "@/types/database.types";


type Participant =
  Database["public"]["Tables"]["participants"]["Row"];

type SportEntry =
  Database["public"]["Tables"]["participant_sport_entries"]["Row"];

type BiometricStatus =
  Database["public"]["Enums"]["biometric_status"];


type ParticipantRecord = Pick<
  Participant,
  | "id"
  | "registration_id"
  | "surname"
  | "first_name"
  | "other_names"
  | "gender"
  | "date_of_birth"
  | "state_id"
  | "school_id"
  | "admission_number"
  | "year_admitted"
  | "verification_status"
  | "biometric_status"
  | "created_at"
>;

type SportEntryRecord = Pick<
  SportEntry,
  | "participant_id"
  | "sport_id"
  | "event_id"
>;


function chunk<T>(
  values: T[],
  size: number
): T[][] {
  const result: T[][] = [];

  for (
    let index = 0;
    index < values.length;
    index += size
  ) {
    result.push(
      values.slice(index, index + size)
    );
  }

  return result;
}


function unique(
  values: string[]
): string[] {
  return [...new Set(values)];
}


function matchesBiometricStatus(
  actual: BiometricStatus,
  requested?: string
): boolean {
  if (!requested) {
    return true;
  }

  const status = String(actual);

  switch (requested) {
    case "ENROLLED":
      return status === "ENROLLED";

    case "EXEMPTED":
      return status === "EXEMPTED";

    case "NOT_ENROLLED":
      return status === "NOT_ENROLLED";

    default:
      return false;
  }
}


function nigeriaDateBoundary(
  date: string,
  nextDay = false
): string {
  const value = new Date(
    `${date}T00:00:00+01:00`
  );

  if (nextDay) {
    value.setUTCDate(
      value.getUTCDate() + 1
    );
  }

  return value.toISOString();
}


export async function getParticipantExportData(
  request: ParticipantExportRequest
): Promise<ParticipantExportDataset> {
  await authorizeAction(
    PERMISSIONS.PARTICIPANTS_VIEW
  );

  const configuration =
    await validateExportConfiguration(
      request.configuration
    );

  const {
    editionId,
    stateId,
    filters,
  } = configuration;

  const supabase =
    await createClient();

  const {
    PAGE_SIZE,
    MAX_RECORDS,
    MAX_SPORT_ENTRIES,
    REFERENCE_BATCH_SIZE,
  } = PARTICIPANT_EXPORT_LIMITS;


  // ================================================
  // 1. REPORT METADATA
  // ================================================

  const {
    data: edition,
    error: editionError,
  } = await supabase
    .from("championship_editions")
    .select("id,name,year")
    .eq("id", editionId)
    .single();

  if (editionError) {
    handleDatabaseError(editionError);
  }

  if (!edition) {
    throw new BulkManagementError(
      "Championship edition unavailable.",
      "NOT_FOUND"
    );
  }

  let stateName = "All authorized states";

  if (stateId) {
    const { data, error } =
      await supabase
        .from("states")
        .select("name")
        .eq("id", stateId)
        .single();

    if (error) {
      handleDatabaseError(error);
    }

    if (!data) {
      throw new BulkManagementError(
        "State unavailable.",
        "NOT_FOUND"
      );
    }

    stateName = data.name;
  }


  // ================================================
  // 2. PARTICIPANT RECORDS
  // ================================================

  const participants: ParticipantRecord[] = [];

  let scannedRecords = 0;

  for (
    let offset = 0;
    ;
    offset += PAGE_SIZE
  ) {
    let query = supabase
      .from("participants")
      .select(`
        id,
        registration_id,
        surname,
        first_name,
        other_names,
        gender,
        date_of_birth,
        state_id,
        school_id,
        admission_number,
        year_admitted,
        verification_status,
        biometric_status,
        created_at
      `)
      .eq("edition_id", editionId)
      .is("deleted_at", null);

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    if (filters.schoolId) {
      query = query.eq(
        "school_id",
        filters.schoolId
      );
    }

    if (filters.gender) {
      query = query.eq(
        "gender",
        filters.gender
      );
    }

    if (filters.verificationStatus) {
      query = query.eq(
        "verification_status",
        filters.verificationStatus
      );
    }

    if (filters.dateFrom) {
      query = query.gte(
        "created_at",
        nigeriaDateBoundary(
          filters.dateFrom
        )
      );
    }

    if (filters.dateTo) {
      query = query.lt(
        "created_at",
        nigeriaDateBoundary(
          filters.dateTo,
          true
        )
      );
    }

    const { data, error } =
      await query
        .order("id")
        .range(
          offset,
          offset + PAGE_SIZE - 1
        );

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    scannedRecords += records.length;

    if (scannedRecords > MAX_RECORDS) {
      throw new BulkManagementError(
        "This report exceeds the current 5,000-record scan limit. Select a narrower state, school or registration date range.",
        "VALIDATION_ERROR"
      );
    }

    participants.push(
      ...records.filter(
        (participant) =>
          matchesBiometricStatus(
            participant.biometric_status,
            filters.biometricStatus
          )
      )
    );

    if (records.length < PAGE_SIZE) {
      break;
    }
  }


  // ================================================
  // 3. SPORT AND EVENT ENTRIES
  // ================================================

  const sportEntries: SportEntryRecord[] = [];

  const needsSportEntries =
    Boolean(filters.sportId) ||
    Boolean(filters.eventId) ||
    request.columns.includes("sports") ||
    request.columns.includes("events") ||
    (
      request.configuration.fileFormat === "XLSX" &&
      request.includeSportEntries
    );

  if (needsSportEntries) {
    for (const ids of chunk(
      participants.map(
        (participant) => participant.id
      ),
      REFERENCE_BATCH_SIZE
    )) {
      for (
        let offset = 0;
        ;
        offset += PAGE_SIZE
      ) {
        let query = supabase
          .from("participant_sport_entries")
          .select(`
            participant_id,
            sport_id,
            event_id
          `)
          .eq("edition_id", editionId)
          .in("participant_id", ids);

        if (stateId) {
          query = query.eq(
            "state_id",
            stateId
          );
        }

        const { data, error } =
          await query
            .order("id")
            .range(
              offset,
              offset + PAGE_SIZE - 1
            );

        if (error) {
          handleDatabaseError(error);
        }

        const records = data ?? [];

        sportEntries.push(...records);

        if (
          sportEntries.length >
          MAX_SPORT_ENTRIES
        ) {
          throw new BulkManagementError(
            "Too many sport entries. Narrow the report scope.",
            "VALIDATION_ERROR"
          );
        }

        if (records.length < PAGE_SIZE) {
          break;
        }
      }
    }
  }


  // ================================================
  // 4. APPLY SPORT AND EVENT FILTERS
  // ================================================

  const matchingParticipantIds =
    new Set(
      sportEntries
        .filter((entry) => {
          if (
            filters.sportId &&
            entry.sport_id !== filters.sportId
          ) {
            return false;
          }

          if (
            filters.eventId &&
            entry.event_id !== filters.eventId
          ) {
            return false;
          }

          return true;
        })
        .map(
          (entry) => entry.participant_id
        )
    );

  const filteredParticipants =
    filters.sportId || filters.eventId
      ? participants.filter(
          (participant) =>
            matchingParticipantIds.has(
              participant.id
            )
        )
      : participants;

  const filteredIds = new Set(
    filteredParticipants.map(
      (participant) => participant.id
    )
  );

  const filteredSportEntries =
    sportEntries.filter(
      (entry) =>
        filteredIds.has(
          entry.participant_id
        ) &&
        (
          !filters.sportId ||
          entry.sport_id === filters.sportId
        ) &&
        (
          !filters.eventId ||
          entry.event_id === filters.eventId
        )
    );


  // ================================================
  // 5. RESOLVE REFERENCE NAMES
  // ================================================

  const schools = new Map<string, string>();

  const states = new Map<string, string>();

  const sports = new Map<string, string>();

  const events = new Map<string, string>();

  for (const ids of chunk(
    unique(
      filteredParticipants.map(
        (participant) => participant.school_id
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("schools")
        .select("id,name")
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const school of data ?? []) {
      schools.set(
        school.id,
        school.name
      );
    }
  }

  for (const ids of chunk(
    unique(
      filteredParticipants.map(
        (participant) => participant.state_id
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("states")
        .select("id,name")
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const state of data ?? []) {
      states.set(
        state.id,
        state.name
      );
    }
  }

  for (const ids of chunk(
    unique(
      filteredSportEntries.map(
        (entry) => entry.sport_id
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("sports")
        .select("id,name")
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const sport of data ?? []) {
      sports.set(
        sport.id,
        sport.name
      );
    }
  }

  for (const ids of chunk(
    unique(
      filteredSportEntries.flatMap(
        (entry) =>
          entry.event_id
            ? [entry.event_id]
            : []
      )
    ),
    REFERENCE_BATCH_SIZE
  )) {
    const { data, error } =
      await supabase
        .from("championship_events")
        .select("id,name")
        .eq("edition_id", editionId)
        .in("id", ids);

    if (error) {
      handleDatabaseError(error);
    }

    for (const event of data ?? []) {
      events.set(
        event.id,
        event.name
      );
    }
  }


  // ================================================
  // 6. GROUP SPORT ENTRIES BY PARTICIPANT
  // ================================================

  const entriesByParticipant =
    new Map<string, SportEntryRecord[]>();

  for (const entry of filteredSportEntries) {
    const existing =
      entriesByParticipant.get(
        entry.participant_id
      ) ?? [];

    existing.push(entry);

    entriesByParticipant.set(
      entry.participant_id,
      existing
    );
  }


  // ================================================
  // 7. BUILD EXPORT DATASET
  // ================================================

  const rows: ParticipantExportRow[] = [];

  const sportRows: ParticipantSportExportRow[] = [];

  filteredParticipants.sort(
    (first, second) =>
      first.registration_id.localeCompare(
        second.registration_id
      )
  );

  for (const participant of filteredParticipants) {
    const entries =
      entriesByParticipant.get(
        participant.id
      ) ?? [];

    const sportNames = unique(
      entries.map(
        (entry) =>
          sports.get(entry.sport_id) ??
          "Unavailable sport"
      )
    ).sort();

    const eventNames = unique(
      entries.flatMap(
        (entry) =>
          entry.event_id
            ? [
                events.get(entry.event_id) ??
                "Unavailable event",
              ]
            : []
      )
    ).sort();

    rows.push({
      registrationId:
        participant.registration_id,

      surname:
        participant.surname,

      firstName:
        participant.first_name,

      otherNames:
        participant.other_names ?? "",

      gender:
        formatExportStatus(
          participant.gender
        ),

      dateOfBirth:
        participant.date_of_birth,

      state:
        states.get(participant.state_id) ??
        "Unavailable state",

      school:
        schools.get(participant.school_id) ??
        "Unavailable school",

      admissionNumber:
        participant.admission_number,

      yearAdmitted:
        participant.year_admitted,

      sports:
        sportNames.join("; "),

      events:
        eventNames.join("; "),

      verificationStatus:
        formatExportStatus(
          participant.verification_status
        ),

      biometricStatus:
        formatExportStatus(
          participant.biometric_status
        ),

      registrationDate:
        formatNigeriaDateTime(
          participant.created_at
        ),
    });

    for (const entry of entries) {
      sportRows.push({
        registrationId:
          participant.registration_id,

        sport:
          sports.get(entry.sport_id) ??
          "Unavailable sport",

        event:
          entry.event_id
            ? events.get(entry.event_id) ??
              "Unavailable event"
            : "",
      });
    }
  }

  return {
    editionName:
      `${edition.name} (${edition.year})`,

    stateName,

    generatedAt:
      new Date().toISOString(),

    participants: rows,

    sportEntries: sportRows,
  };
}