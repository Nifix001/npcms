import { z } from "zod";

import {
  assignableAdministratorRoleSchema,
  administratorReasonSchema,
} from "./administrator-management.schema";

import {
  ADMINISTRATOR_STATUS_LIMITS,
} from "../constants/administrator-status.constants";

const versionSchema =
  z.number()
    .int()
    .positive();

export const administratorAccountStatusDetailsSchema =
  z.object({
    userId: z.uuid(),

    fullName: z.string().min(1),

    role: assignableAdministratorRoleSchema,

    stateId: z.uuid().nullable(),

    stateName: z.string().nullable(),

    profileActive: z.boolean(),

    membershipActive: z.boolean(),

    statusVersion: versionSchema,

    assignmentVersion: versionSchema,

    canActivate: z.boolean(),

    hasUnresolvedInvitation: z.boolean(),
  })
  .strict()
  .refine(
    (value) =>
      value.role === "STATE_ADMIN"
        ? value.stateId !== null
        : value.stateId === null,
    {
      path: ["stateId"],

      message:
        "Invalid administrator jurisdiction.",
    }
  );

export const administratorStatusChangeRequestSchema =
  z.object({
    requestId: z.uuid(),

    userId: z.uuid(),

    active: z.boolean(),

    expectedStatusVersion: versionSchema,

    expectedAssignmentVersion: versionSchema,

    reason: administratorReasonSchema,
  })
  .strict();

export const administratorStatusChangeResultSchema =
  z.object({
    historyId: z.uuid(),

    userId: z.uuid(),

    active: z.boolean(),

    statusVersion: z.number()
      .int()
      .min(2),

    reused: z.boolean(),
  })
  .strict();

export const administratorStatusHistoryRecordSchema =
  z.object({
    id: z.uuid(),

    userId: z.uuid(),

    previousActive: z.boolean(),

    newActive: z.boolean(),

    previousVersion: versionSchema,

    newVersion: versionSchema,

    reason: administratorReasonSchema,

    changedBy: z.uuid(),

    changedByName: z.string().min(1),

    createdAt: z.iso.datetime({
      offset: true,
    }),
  })
  .strict()
  .superRefine((value, context) => {

    if (
      value.previousActive ===
        value.newActive
    ) {
      context.addIssue({
        code: "custom",

        path: ["newActive"],

        message:
          "History must represent a status change.",
      });
    }

    if (
      value.newVersion !==
        value.previousVersion + 1
    ) {
      context.addIssue({
        code: "custom",

        path: ["newVersion"],

        message:
          "Invalid status version sequence.",
      });
    }

    if (
      value.userId === value.changedBy
    ) {
      context.addIssue({
        code: "custom",

        path: ["changedBy"],

        message:
          "Self-management is prohibited.",
      });
    }
  });

export const administratorStatusHistorySchema =
  z.array(
    administratorStatusHistoryRecordSchema
  )
  .max(
    ADMINISTRATOR_STATUS_LIMITS
      .MAX_HISTORY_RECORDS
  );