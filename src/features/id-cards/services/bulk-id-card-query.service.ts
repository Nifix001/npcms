import "server-only";

import {
  createClient,
} from "@/lib/supabase/server";

import {
  BulkManagementError,
  handleDatabaseError,
} from "@/features/bulk-management/utils/bulk-management-error";

import {
  authorizeIdCardAccess,
  resolveIdCardStateScope,
} from "./id-card-authorization.service";

import {
  bulkIdCardCandidateFiltersSchema,
} from "../schemas/bulk-id-card.schema";

import {
  formatIdCardParticipantName,
} from "../utils/id-card-formatters";

import type {
  BulkIdCardCandidateResult,
  BulkIdCardOptions,
} from "../types/bulk-id-card.types";

export async function getBulkIdCardOptions():
  Promise<BulkIdCardOptions> {
  const access =
    await authorizeIdCardAccess(
      "GENERATE"
    );

  const supabase =
    await createClient();

  let statesQuery = supabase
    .from("states")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  let schoolsQuery = supabase
    .from("schools")
    .select("id, name, state_id")
    .is("deleted_at", null)
    .order("name")
    .limit(1000);

  if (access.stateId) {
    statesQuery = statesQuery.eq(
      "id",
      access.stateId
    );

    schoolsQuery = schoolsQuery.eq(
      "state_id",
      access.stateId
    );
  }

  const [
    states,
    schools,
    editions,
  ] = await Promise.all([
    statesQuery,

    schoolsQuery,

    supabase
      .from("championship_editions")
      .select("id, name")
      .order("year", {
        ascending: false,
      }),
  ]);

  for (const result of [
    states,
    schools,
    editions,
  ]) {
    if (result.error) {
      handleDatabaseError(
        result.error
      );
    }
  }

  return {
    states: states.data ?? [],

    schools: (schools.data ?? []).map(
      (school) => ({
        id: school.id,

        name: school.name,

        stateId: school.state_id,
      })
    ),

    editions: editions.data ?? [],

    restrictedStateId:
      access.stateId,
  };
}

export async function listBulkIdCardCandidates(
  input: unknown = {}
): Promise<BulkIdCardCandidateResult> {
  const filters =
    bulkIdCardCandidateFiltersSchema.parse(
      input
    );

  const { stateId } =
    await resolveIdCardStateScope(
      filters.stateId,
      "GENERATE"
    );

  const supabase =
    await createClient();

  const from =
    (filters.page - 1) *
    filters.pageSize;

  const to =
    from + filters.pageSize - 1;

  let query = supabase
    .from("participants")
    .select(
      `
      id,
      registration_id,
      surname,
      first_name,
      other_names,
      school_id,
      state_id,
      edition_id,
      verification_status
      `,
      {
        count: "exact",
      }
    )
    .is("deleted_at", null)
    .eq(
      "verification_status",
      "VERIFIED"
    );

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

  if (filters.editionId) {
    query = query.eq(
      "edition_id",
      filters.editionId
    );
  }

  if (filters.search) {
    const search =
      filters.search.replace(
        /'/g,
        ""
      );

    if (search) {
      query = query.or(
        [
          `surname.ilike.%${search}%`,

          `first_name.ilike.%${search}%`,

          `registration_id.ilike.%${search}%`,
        ].join(",")
      );
    }
  }

  const {
    data: participants,
    error,
    count,
  } = await query
    .order("surname")
    .order("first_name")
    .order("id")
    .range(from, to);

  if (error) {
    handleDatabaseError(error);
  }

  const rows =
    participants ?? [];

  if (rows.length === 0) {
    return {
      data: [],

      total: count ?? 0,

      page: filters.page,

      pageSize: filters.pageSize,

      totalPages: Math.ceil(
        (count ?? 0) /
          filters.pageSize
      ),
    };
  }

  const schoolIds = Array.from(
    new Set(
      rows.map(
        (row) => row.school_id
      )
    )
  );

  const stateIds = Array.from(
    new Set(
      rows.map(
        (row) => row.state_id
      )
    )
  );

  const [
    schools,
    states,
  ] = await Promise.all([
    supabase
      .from("schools")
      .select("id, name, state_id")
      .in("id", schoolIds)
      .is("deleted_at", null),

    supabase
      .from("states")
      .select("id, name")
      .in("id", stateIds),
  ]);

  if (schools.error) {
    handleDatabaseError(
      schools.error
    );
  }

  if (states.error) {
    handleDatabaseError(
      states.error
    );
  }

  const schoolMap = new Map(
    (schools.data ?? []).map(
      (school) => [
        school.id,
        school,
      ]
    )
  );

  const stateMap = new Map(
    (states.data ?? []).map(
      (state) => [
        state.id,
        state.name,
      ]
    )
  );

  return {
    data: rows.map((participant) => {
      const school = schoolMap.get(
        participant.school_id
      );

      const stateName = stateMap.get(
        participant.state_id
      );

      if (
        !school ||
        school.state_id !==
          participant.state_id ||
        !stateName
      ) {
        throw new BulkManagementError(
          "Participant school or state information is unavailable.",
          "CONFLICT"
        );
      }

      return {
        participantId:
          participant.id,

        registrationId:
          participant.registration_id,

        participantName:
          formatIdCardParticipantName(
            participant.surname,
            participant.first_name,
            participant.other_names
          ),

        schoolId:
          participant.school_id,

        schoolName:
          school.name,

        stateId:
          participant.state_id,

        stateName,

        editionId:
          participant.edition_id,

        verificationStatus:
          participant.verification_status,
      };
    }),

    total: count ?? 0,

    page: filters.page,

    pageSize: filters.pageSize,

    totalPages: Math.ceil(
      (count ?? 0) /
        filters.pageSize
    ),
  };
}