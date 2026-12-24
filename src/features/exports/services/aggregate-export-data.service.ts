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
  AGGREGATE_EXPORT_COLUMNS,
  AGGREGATE_EXPORT_LIMITS,
  AGGREGATE_REPORT_LABELS,
} from "../constants/aggregate-export.constants";

import type {
  AggregateExportRequest,
  AggregateExportDataset,
  AggregateReportSheet,
  ParticipationStatistics,
} from "../types/aggregate-export.types";

import type {
  Database,
} from "@/types/database.types";

type Participant = Pick<
  Database["public"]["Tables"]["participants"]["Row"],
  | "id"
  | "state_id"
  | "school_id"
  | "gender"
  | "verification_status"
  | "biometric_status"
>;

type SportEntry = Pick<
  Database["public"]["Tables"]["participant_sport_entries"]["Row"],
  | "participant_id"
  | "sport_id"
  | "event_id"
>;

interface ParticipationGroup {
  participants: Participant[];

  schools: Set<string>;

  states: Set<string>;

  sports: Set<string>;

  events: Set<string>;

  sportEntries: number;
}

function createGroup(): ParticipationGroup {
  return {
    participants: [],
    schools: new Set(),
    states: new Set(),
    sports: new Set(),
    events: new Set(),
    sportEntries: 0,
  };
}

function getGroup(
  groups: Map<string, ParticipationGroup>,
  id: string
): ParticipationGroup {
  let group = groups.get(id);

  if (!group) {
    group = createGroup();
    groups.set(id, group);
  }

  return group;
}

function addParticipant(
  group: ParticipationGroup,
  participant: Participant
) {
  group.participants.push(participant);

  group.schools.add(
    participant.school_id
  );

  group.states.add(
    participant.state_id
  );
}

function addSportEntry(
  group: ParticipationGroup,
  entry: SportEntry
) {
  group.sports.add(entry.sport_id);

  if (entry.event_id) {
    group.events.add(entry.event_id);
  }

  group.sportEntries += 1;
}

function calculateStatistics(
  participants: Participant[]
): ParticipationStatistics {
  const statistics: ParticipationStatistics = {
    totalParticipants: participants.length,

    male: 0,
    female: 0,

    verified: 0,
    pending: 0,
    rejected: 0,
    otherVerificationStatus: 0,

    biometricEnrolled: 0,
    biometricExempted: 0,
    biometricOutstanding: 0,

    verificationRate: 0,
  };

  for (const participant of participants) {
    if (participant.gender === "MALE") {
      statistics.male += 1;
    }

    if (participant.gender === "FEMALE") {
      statistics.female += 1;
    }

    switch (String(participant.verification_status)) {
      case "VERIFIED":
        statistics.verified += 1;
        break;

      case "PENDING":
        statistics.pending += 1;
        break;

      case "REJECTED":
        statistics.rejected += 1;
        break;

      default:
        statistics.otherVerificationStatus += 1;
    }

    switch (String(participant.biometric_status)) {
      case "ENROLLED":
        statistics.biometricEnrolled += 1;
        break;

      case "EXEMPTED":
        statistics.biometricExempted += 1;
        break;

      default:
        statistics.biometricOutstanding += 1;
    }
  }

  statistics.verificationRate =
    statistics.totalParticipants > 0
      ? Number(
          (
            statistics.verified /
            statistics.totalParticipants *
            100
          ).toFixed(2)
        )
      : 0;

  return statistics;
}

function statisticsValues(
  statistics: ParticipationStatistics
): number[] {
  return [
    statistics.totalParticipants,
    statistics.male,
    statistics.female,
    statistics.verified,
    statistics.pending,
    statistics.rejected,
    statistics.otherVerificationStatus,
    statistics.biometricEnrolled,
    statistics.biometricExempted,
    statistics.biometricOutstanding,
  ];
}

function enforceLimit(
  count: number,
  maximum: number,
  message: string
) {
  if (count > maximum) {
    throw new BulkManagementError(
      message,
      "VALIDATION_ERROR"
    );
  }
}

export async function getAggregateExportData(
  request: AggregateExportRequest
): Promise<AggregateExportDataset> {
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
  } = configuration;

  const reportType =
    request.configuration.reportType;

  const supabase =
    await createClient();

  const {
    PAGE_SIZE,
    MAX_PARTICIPANTS,
    MAX_SPORT_ENTRIES,
    MAX_REFERENCE_RECORDS,
  } = AGGREGATE_EXPORT_LIMITS;

  // ==========================================
  // 1. REPORT METADATA
  // ==========================================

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

  // ==========================================
  // 2. STATE REFERENCES
  // ==========================================

  const states = new Map<string, string>();

  let stateQuery = supabase
    .from("states")
    .select("id,name")
    .order("name");

  if (stateId) {
    stateQuery = stateQuery.eq(
      "id",
      stateId
    );
  }

  const {
    data: stateRecords,
    error: stateError,
  } = await stateQuery;

  if (stateError) {
    handleDatabaseError(stateError);
  }

  for (const state of stateRecords ?? []) {
    states.set(state.id, state.name);
  }

  if (stateId) {
    const selectedState = states.get(stateId);

    if (!selectedState) {
      throw new BulkManagementError(
        "Selected state unavailable.",
        "NOT_FOUND"
      );
    }

    stateName = selectedState;
  }

  // ==========================================
  // 3. SCHOOL REFERENCES
  // ==========================================

  const schools = new Map<
    string,
    {
      name: string;
      code: string;
      stateId: string;
    }
  >();

  for (
    let offset = 0;
    ;
    offset += PAGE_SIZE
  ) {
    let query = supabase
      .from("schools")
      .select("id,name,school_code,state_id");

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    const { data, error } = await query
      .order("id")
      .range(
        offset,
        offset + PAGE_SIZE - 1
      );

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    for (const school of records) {
      schools.set(school.id, {
        name: school.name,
        code: school.school_code,
        stateId: school.state_id,
      });
    }

    enforceLimit(
      schools.size,
      MAX_REFERENCE_RECORDS,
      "Too many schools. Select a narrower state scope."
    );

    if (records.length < PAGE_SIZE) {
      break;
    }
  }

  // ==========================================
  // 4. SPORT REFERENCES
  // ==========================================

  const sports = new Map<
    string,
    {
      name: string;
      code: string;
    }
  >();

  for (
    let offset = 0;
    ;
    offset += PAGE_SIZE
  ) {
    const { data, error } =
      await supabase
        .from("sports")
        .select("id,name,code")
        .order("id")
        .range(
          offset,
          offset + PAGE_SIZE - 1
        );

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    for (const sport of records) {
      sports.set(sport.id, {
        name: sport.name,
        code: sport.code,
      });
    }

    enforceLimit(
      sports.size,
      MAX_REFERENCE_RECORDS,
      "Too many sport references."
    );

    if (records.length < PAGE_SIZE) {
      break;
    }
  }

  // ==========================================
  // 5. PARTICIPANT RECORDS
  // ==========================================

  const participants = new Map<
    string,
    Participant
  >();

  const schoolGroups = new Map<
    string,
    ParticipationGroup
  >();

  const stateGroups = new Map<
    string,
    ParticipationGroup
  >();

  const sportGroups = new Map<
    string,
    ParticipationGroup
  >();

  const nationalGroup = createGroup();

  let participantCursor: string | null = null;

  while (true) {
    let query = supabase
      .from("participants")
      .select(`
        id,
        state_id,
        school_id,
        gender,
        verification_status,
        biometric_status
      `)
      .eq("edition_id", editionId)
      .is("deleted_at", null);

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    if (participantCursor) {
      query = query.gt(
        "id",
        participantCursor
      );
    }

    const { data, error } = await query
      .order("id")
      .limit(PAGE_SIZE);

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    for (const participant of records) {
      participants.set(
        participant.id,
        participant
      );

      addParticipant(
        getGroup(
          schoolGroups,
          participant.school_id
        ),
        participant
      );

      addParticipant(
        getGroup(
          stateGroups,
          participant.state_id
        ),
        participant
      );

      addParticipant(
        nationalGroup,
        participant
      );
    }

    enforceLimit(
      participants.size,
      MAX_PARTICIPANTS,
      "This report exceeds the participant processing limit. Select an individual state."
    );

    if (records.length < PAGE_SIZE) {
      break;
    }

    participantCursor =
      records[records.length - 1].id;
  }

  // ==========================================
  // 6. MULTI-SPORT PARTICIPATION
  // ==========================================

  const sportParticipantIds = new Map<
    string,
    Set<string>
  >();

  let scannedEntries = 0;

  let entryCursor: string | null = null;

  while (true) {
    let query = supabase
      .from("participant_sport_entries")
      .select(`
        id,
        participant_id,
        sport_id,
        event_id
      `)
      .eq("edition_id", editionId);

    if (stateId) {
      query = query.eq(
        "state_id",
        stateId
      );
    }

    if (entryCursor) {
      query = query.gt(
        "id",
        entryCursor
      );
    }

    const { data, error } = await query
      .order("id")
      .limit(PAGE_SIZE);

    if (error) {
      handleDatabaseError(error);
    }

    const records = data ?? [];

    scannedEntries += records.length;

    enforceLimit(
      scannedEntries,
      MAX_SPORT_ENTRIES,
      "This report exceeds the sport-entry processing limit."
    );

    for (const entry of records) {
      const participant = participants.get(
        entry.participant_id
      );

      // Excludes archived or out-of-scope participants.
      if (!participant) {
        continue;
      }

      const sportGroup = getGroup(
        sportGroups,
        entry.sport_id
      );

      let registeredIds =
        sportParticipantIds.get(
          entry.sport_id
        );

      if (!registeredIds) {
        registeredIds = new Set<string>();

        sportParticipantIds.set(
          entry.sport_id,
          registeredIds
        );
      }

      // Count each participant only once per sport.
      if (
        !registeredIds.has(
          participant.id
        )
      ) {
        registeredIds.add(
          participant.id
        );

        addParticipant(
          sportGroup,
          participant
        );
      }

      addSportEntry(
        sportGroup,
        entry
      );

      addSportEntry(
        getGroup(
          schoolGroups,
          participant.school_id
        ),
        entry
      );

      addSportEntry(
        getGroup(
          stateGroups,
          participant.state_id
        ),
        entry
      );

      addSportEntry(
        nationalGroup,
        entry
      );
    }

    if (records.length < PAGE_SIZE) {
      break;
    }

    entryCursor =
      records[records.length - 1].id;
  }

  // ==========================================
  // 7. SCHOOL REPORT
  // ==========================================

  const schoolSheet: AggregateReportSheet = {
    name: "School Participation",

    headers: [
      ...AGGREGATE_EXPORT_COLUMNS.SCHOOLS,
    ],

    rows: [...schoolGroups.entries()]
      .map(([schoolId, group]) => {
        const school = schools.get(schoolId);

        const schoolStateId =
          school?.stateId ??
          group.participants[0]?.state_id;

        const statistics =
          calculateStatistics(
            group.participants
          );

        return [
          states.get(schoolStateId) ??
            "Unavailable state",

          school?.code ?? "",

          school?.name ??
            "Unavailable school",

          ...statisticsValues(statistics),

          group.sports.size,

          group.sportEntries,

          statistics.verificationRate,
        ];
      })
      .sort((first, second) =>
        String(first[0]).localeCompare(
          String(second[0])
        ) ||
        String(first[2]).localeCompare(
          String(second[2])
        )
      ),
  };

  // ==========================================
  // 8. STATE REPORT
  // ==========================================

  const stateSheet: AggregateReportSheet = {
    name: "State Participation",

    headers: [
      ...AGGREGATE_EXPORT_COLUMNS.STATES,
    ],

    rows: [...states.entries()]
      .map(([id, name]) => {
        const group =
          stateGroups.get(id) ??
          createGroup();

        const statistics =
          calculateStatistics(
            group.participants
          );

        return [
          name,

          group.schools.size,

          ...statisticsValues(statistics),

          group.sports.size,

          group.sportEntries,

          statistics.verificationRate,
        ];
      })
      .sort((first, second) =>
        String(first[0]).localeCompare(
          String(second[0])
        )
      ),
  };

  // ==========================================
  // 9. SPORT REPORT
  // ==========================================

  const sportSheet: AggregateReportSheet = {
    name: "Sports Participation",

    headers: [
      ...AGGREGATE_EXPORT_COLUMNS.SPORTS,
    ],

    rows: [...sportGroups.entries()]
      .map(([sportId, group]) => {
        const sport = sports.get(sportId);

        const statistics =
          calculateStatistics(
            group.participants
          );

        return [
          sport?.code ?? "",

          sport?.name ??
            "Unavailable sport",

          statistics.totalParticipants,

          statistics.male,

          statistics.female,

          statistics.verified,

          group.schools.size,

          group.states.size,

          group.events.size,

          group.sportEntries,
        ];
      })
      .sort((first, second) =>
        Number(second[2]) -
        Number(first[2])
      ),
  };

  // ==========================================
  // 10. NATIONAL SUMMARY
  // ==========================================

  const nationalStatistics =
    calculateStatistics(
      nationalGroup.participants
    );

  const nationalSheet: AggregateReportSheet = {
    name: "National Summary",

    headers: [
      ...AGGREGATE_EXPORT_COLUMNS.NATIONAL_SUMMARY,
    ],

    rows: [
      [
        "Participating States",
        nationalGroup.states.size,
      ],
      [
        "Participating Schools",
        nationalGroup.schools.size,
      ],
      [
        "Total Participants",
        nationalStatistics.totalParticipants,
      ],
      [
        "Male Participants",
        nationalStatistics.male,
      ],
      [
        "Female Participants",
        nationalStatistics.female,
      ],
      [
        "Verified Participants",
        nationalStatistics.verified,
      ],
      [
        "Pending Verification",
        nationalStatistics.pending,
      ],
      [
        "Rejected Participants",
        nationalStatistics.rejected,
      ],
      [
        "Other Verification Status",
        nationalStatistics.otherVerificationStatus,
      ],
      [
        "Biometric Enrolled",
        nationalStatistics.biometricEnrolled,
      ],
      [
        "Biometric Exempted",
        nationalStatistics.biometricExempted,
      ],
      [
        "Biometric Outstanding",
        nationalStatistics.biometricOutstanding,
      ],
      [
        "Sports Represented",
        nationalGroup.sports.size,
      ],
      [
        "Events Represented",
        nationalGroup.events.size,
      ],
      [
        "Total Sport Entries",
        nationalGroup.sportEntries,
      ],
      [
        "Verification Rate (%)",
        nationalStatistics.verificationRate,
      ],
    ],
  };

  let sheets: AggregateReportSheet[];

  switch (reportType) {
    case "SCHOOLS":
      sheets = [schoolSheet];
      break;

    case "STATES":
      sheets = [stateSheet];
      break;

    case "SPORTS":
      sheets = [sportSheet];
      break;

    case "NATIONAL_SUMMARY":
      sheets =
        request.configuration.fileFormat === "XLSX"
          ? [
              nationalSheet,
              stateSheet,
              schoolSheet,
              sportSheet,
            ]
          : [nationalSheet];

      break;

    default:
      throw new BulkManagementError(
        "Unsupported report category.",
        "VALIDATION_ERROR"
      );
  }

  return {
    reportType,

    reportName:
      AGGREGATE_REPORT_LABELS[reportType],

    editionName:
      `${edition.name} (${edition.year})`,

    stateName,

    generatedAt:
      new Date().toISOString(),

    totalParticipants:
      participants.size,

    totalRows:
      sheets.reduce(
        (total, sheet) =>
          total + sheet.rows.length,
        0
      ),

    sheets,
  };
}