import { z } from "zod";

import {
  ADMINISTRATOR_ACTIVITY_TYPES,
  ADMINISTRATOR_ACTIVITY_LIMITS,
} from "../constants/administrator-activity.constants";

const roleSchema =
  z.enum([
    "SUPER_ADMIN",
    "NATIONAL_ADMIN",
    "STATE_ADMIN",
  ]);

const activityTypeSchema =
  z.enum(
    ADMINISTRATOR_ACTIVITY_TYPES
  );

const countSchema =
  z.number().int().nonnegative();

export const administratorActivityFiltersSchema =
  z.object({

    search:
      z.string()
        .trim()
        .max(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .MAX_SEARCH_LENGTH
        )
        .default(""),

    activityType:
      z.union([

        activityTypeSchema,

        z.literal("ALL"),

      ])
      .default("ALL"),

    page:
      z.number()
        .int()
        .min(1)
        .max(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .MAX_PAGE
        )
        .default(1),

    pageSize:
      z.number()
        .int()
        .min(1)
        .max(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .MAX_PAGE_SIZE
        )
        .default(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .DEFAULT_PAGE_SIZE
        ),

  })
  .strict();

export const administratorActivityRecordSchema =
  z.object({

    id: z.uuid(),

    activityType:
      activityTypeSchema,

    actorUserId:
      z.uuid().nullable(),

    actorName:
      z.string().nullable(),

    actorRole:
      roleSchema.nullable(),

    targetUserId:
      z.uuid().nullable(),

    targetName:
      z.string().nullable(),

    targetRole:
      roleSchema.nullable(),

    targetStateName:
      z.string().nullable(),

    previousTargetStateName:
      z.string().nullable(),

    sourceTable:
      z.enum([

        "administrator_invitations",

        "admin_memberships",

        "profiles",

      ]),

    details:
      z.record(
        z.string(),
        z.unknown()
      ),

    createdAt:
      z.iso.datetime({
        offset: true,
      }),

  })
  .strict();

export const administratorActivitySummarySchema =
  z.object({

    total: countSchema,

    invitations: countSchema,

    assignmentChanges: countSchema,

    accountStatusChanges: countSchema,

    profileUpdates: countSchema,

    last24Hours: countSchema,

  })
  .strict();

export const administratorActivityResultSchema =
  z.object({

    records:
      z.array(
        administratorActivityRecordSchema
      )
      .max(
        ADMINISTRATOR_ACTIVITY_LIMITS
          .MAX_PAGE_SIZE
      ),

    total:
      countSchema,

    page:
      z.number()
        .int()
        .min(1)
        .max(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .MAX_PAGE
        ),

    pageSize:
      z.number()
        .int()
        .min(1)
        .max(
          ADMINISTRATOR_ACTIVITY_LIMITS
            .MAX_PAGE_SIZE
        ),

    summary:
      administratorActivitySummarySchema,

  })
  .strict()
  .superRefine((value, context) => {

    if (
      value.records.length >
        value.pageSize
    ) {

      context.addIssue({

        code: "custom",

        path: ["records"],

        message:
          "Activity records exceed the requested page size.",

      });

    }

    if (
      value.total >
        value.summary.total
    ) {

      context.addIssue({

        code: "custom",

        path: ["total"],

        message:
          "Filtered total exceeds the scoped activity total.",

      });

    }

  });