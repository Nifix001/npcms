import { z } from "zod";

const countSchema = z
  .number()
  .int()
  .nonnegative()
  .max(Number.MAX_SAFE_INTEGER);

const timestampSchema = z.iso.datetime({
  offset: true,
});

export const dashboardOperationsFiltersSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),
  }).strict();

export const dashboardActivityModuleSchema =
  z.enum([
    "PARTICIPANTS",
    "SCHOOLS",
    "BIOMETRICS",
    "VERIFICATION",
    "DOCUMENTS",
    "PHOTOS",
    "IMPORTS",
    "EXPORTS",
    "ID_CARDS",
  ]);

export const dashboardActivitySchema =
  z.object({
    id: z.uuid(),

    module: dashboardActivityModuleSchema,

    action: z
      .string()
      .min(1)
      .max(128)
      .regex(/^[A-Z][A-Z0-9_]*$/),

    outcome: z.enum([
      "SUCCESS",
      "FAILURE",
      "DENIED",
    ]),

    severity: z.enum([
      "INFO",
      "WARNING",
      "CRITICAL",
    ]),

    stateId: z.uuid().nullable(),

    stateName: z
      .string()
      .min(1)
      .nullable(),

    occurredAt: timestampSchema,
  }).strict();

export const dashboardRegistrationWindowSchema =
  z.object({
    status: z.enum([
      "DRAFT",
      "REGISTRATION_OPEN",
      "REGISTRATION_CLOSED",
      "COMPLETED",
      "ARCHIVED",
    ]),

    enabled: z.boolean(),

    daysUntilClosing: z
      .number()
      .int()
      .nullable(),

    closesAt: timestampSchema.nullable(),

    deadlinePassed: z.boolean(),
  })
  .strict()
  .superRefine((data, context) => {
    if (
      data.closesAt === null &&
      (
        data.daysUntilClosing !== null ||
        data.deadlinePassed
      )
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Registration deadline information is inconsistent.",

        path: ["closesAt"],
      });
    }

    if (
      data.closesAt !== null &&
      data.daysUntilClosing === null
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Registration closing day count is missing.",

        path: ["daysUntilClosing"],
      });
    }
  });

export const dashboardOperationsSchema =
  z.object({
    editionId: z.uuid(),

    stateId: z.uuid().nullable(),

    activityScope: z.literal("ALL_EDITIONS"),

    activityWindowDays: z.literal(7),

    registration:
      dashboardRegistrationWindowSchema,

    operations: z.object({
      failedLast24Hours: countSchema,

      criticalLast24Hours: countSchema,
    }).strict(),

    activities: z
      .array(dashboardActivitySchema)
      .max(15),

    generatedAt: timestampSchema,
  })
  .strict()
  .superRefine((data, context) => {
    const activityIds = new Set<string>();

    const generatedAt =
      Date.parse(data.generatedAt);

    const earliestActivity =
      generatedAt -
      7 * 24 * 60 * 60 * 1000;

    let previousTimestamp =
      Number.POSITIVE_INFINITY;

    data.activities.forEach(
      (activity, index) => {
        if (activityIds.has(activity.id)) {
          context.addIssue({
            code: "custom",

            message:
              "Duplicate dashboard activity.",

            path: ["activities", index, "id"],
          });
        }

        activityIds.add(activity.id);

        if (
          data.stateId !== null &&
          activity.stateId !== data.stateId
        ) {
          context.addIssue({
            code: "custom",

            message:
              "Activity authorization scope mismatch.",

            path: [
              "activities",
              index,
              "stateId",
            ],
          });
        }

        const occurredAt =
          Date.parse(activity.occurredAt);

        if (
          occurredAt > generatedAt ||
          occurredAt < earliestActivity
        ) {
          context.addIssue({
            code: "custom",

            message:
              "Activity timestamp is outside the allowed window.",

            path: [
              "activities",
              index,
              "occurredAt",
            ],
          });
        }

        if (occurredAt > previousTimestamp) {
          context.addIssue({
            code: "custom",

            message:
              "Activities must be ordered newest first.",

            path: ["activities", index],
          });
        }

        previousTimestamp = occurredAt;
      }
    );

    if (data.registration.closesAt !== null) {
      const expectedDeadlinePassed =
        Date.parse(
          data.registration.closesAt
        ) <= generatedAt;

      if (
        data.registration.deadlinePassed !==
        expectedDeadlinePassed
      ) {
        context.addIssue({
          code: "custom",

          message:
            "Registration deadline status is inconsistent.",

          path: [
            "registration",
            "deadlinePassed",
          ],
        });
      }
    }
  });