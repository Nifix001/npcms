import { z } from "zod";

const countSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

const nameSchema = z.string().min(1);

export const dashboardParticipationFiltersSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),
  }).strict();

export const participationSummarySchema =
  z.object({
    totalParticipants: countSchema,

    totalStates: countSchema,

    participatingStates: countSchema,

    statesWithoutParticipants: countSchema,

    activeSchools: countSchema,

    participatingSchools: countSchema,

    sportsRepresented: countSchema,

    sportEntries: countSchema,

    participantsWithSports: countSchema,
  }).strict();

export const stateParticipationSchema =
  z.object({
    id: z.uuid(),

    name: nameSchema,

    code: nameSchema,

    isActive: z.boolean(),

    participants: countSchema,

    verified: countSchema,

    activeSchools: countSchema,

    participatingSchools: countSchema,
  }).strict();

export const schoolParticipationSchema =
  z.object({
    id: z.uuid(),

    name: nameSchema,

    code: nameSchema,

    stateId: z.uuid(),

    stateName: nameSchema,

    isArchived: z.boolean(),

    participants: countSchema.positive(),

    verified: countSchema,
  }).strict();

export const sportParticipationSchema =
  z.object({
    id: z.uuid(),

    name: nameSchema,

    entries: countSchema.positive(),

    participants: countSchema.positive(),

    verified: countSchema,
  }).strict();

export const dashboardParticipationSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),

    summary: participationSummarySchema,

    states: z.array(
      stateParticipationSchema
    ),

    schools: z.array(
      schoolParticipationSchema
    ).max(50),

    sports: z.array(
      sportParticipationSchema
    ),

    generatedAt: z.iso.datetime({
      offset: true,
    }),
  })
  .strict()
  .superRefine((data, context) => {
    const summary = data.summary;

    function assertValid(
      valid: boolean,
      message: string,
      path: (string | number)[]
    ) {
      if (!valid) {
        context.addIssue({
          code: "custom",
          message,
          path,
        });
      }
    }

    assertValid(
      summary.participatingStates +
        summary.statesWithoutParticipants ===
        summary.totalStates,

      "State participation totals do not reconcile.",

      ["summary"]
    );

    assertValid(
      data.states.length === summary.totalStates,

      "State breakdown count mismatch.",

      ["states"]
    );

    assertValid(
      data.states.filter(
        (state) => state.participants > 0
      ).length === summary.participatingStates,

      "Participating state count mismatch.",

      ["states"]
    );

    assertValid(
      data.states.reduce(
        (sum, state) => sum + state.participants,
        0
      ) === summary.totalParticipants,

      "State participant totals do not reconcile.",

      ["states"]
    );

    assertValid(
      data.states.reduce(
        (sum, state) => sum + state.activeSchools,
        0
      ) === summary.activeSchools,

      "Active school totals do not reconcile.",

      ["states"]
    );

    assertValid(
      data.states.reduce(
        (sum, state) =>
          sum + state.participatingSchools,
        0
      ) === summary.participatingSchools,

      "Participating school totals do not reconcile.",

      ["states"]
    );

    assertValid(
      data.schools.length === Math.min(
        50,
        summary.participatingSchools
      ),

      "School ranking count mismatch.",

      ["schools"]
    );

    assertValid(
      data.schools.reduce(
        (sum, school) => sum + school.participants,
        0
      ) <= summary.totalParticipants,

      "School participant totals exceed scope.",

      ["schools"]
    );

    assertValid(
      summary.participatingSchools <=
        summary.totalParticipants,

      "Invalid participating school count.",

      ["summary", "participatingSchools"]
    );

    assertValid(
      data.sports.length === summary.sportsRepresented,

      "Sport breakdown count mismatch.",

      ["sports"]
    );

    assertValid(
      data.sports.reduce(
        (sum, sport) => sum + sport.entries,
        0
      ) === summary.sportEntries,

      "Sport entry totals do not reconcile.",

      ["sports"]
    );

    assertValid(
      summary.participantsWithSports <=
        summary.totalParticipants &&

      summary.participantsWithSports <=
        summary.sportEntries,

      "Invalid unique sport participant count.",

      ["summary", "participantsWithSports"]
    );

    const sportParticipantTotal =
      data.sports.reduce(
        (sum, sport) => sum + sport.participants,
        0
      );

    assertValid(
      summary.participantsWithSports <=
        sportParticipantTotal,

      "Sport participant counts do not reconcile.",

      ["sports"]
    );

    for (const collection of [
      "states",
      "schools",
      "sports",
    ] as const) {
      const items = data[collection];

      assertValid(
        new Set(
          items.map((item) => item.id)
        ).size === items.length,

        "Duplicate participation records.",

        [collection]
      );

      items.forEach((item, index) => {
        assertValid(
          item.verified <= item.participants &&

          item.participants <=
            summary.totalParticipants,

          "Invalid participant or verification count.",

          [collection, index]
        );
      });
    }

    const stateMap = new Map(
      data.states.map(
        (state) => [state.id, state]
      )
    );

    data.schools.forEach((school, index) => {
      const state = stateMap.get(school.stateId);

      assertValid(
        state !== undefined &&

        school.participants <=
          state.participants &&

        school.verified <= state.verified,

        "School does not match its state scope.",

        ["schools", index]
      );
    });

    data.sports.forEach((sport, index) => {
      assertValid(
        sport.participants <= sport.entries &&

        sport.participants <=
          summary.participantsWithSports,

        "Invalid sport entry or participant count.",

        ["sports", index]
      );
    });

    if (data.stateId !== null) {
      assertValid(
        data.states.length === 1 &&

        data.states[0]?.id === data.stateId &&

        data.schools.every(
          (school) =>
            school.stateId === data.stateId
        ),

        "State authorization scope mismatch.",

        ["stateId"]
      );
    }
  });