import { z } from "zod";

import {
  assignableAdministratorRoleSchema,
  administratorReasonSchema,
} from "./administrator-management.schema";

import {
  ADMINISTRATOR_ASSIGNMENT_LIMITS,
} from "../constants/administrator-assignment.constants";

function validRoleState(
  role: "STATE_ADMIN" | "NATIONAL_ADMIN",
  stateId: string | null
): boolean {
  return role === "STATE_ADMIN"
    ? stateId !== null
    : stateId === null;
}

export const administratorAssignmentRequestSchema =
  z.object({
    requestId: z.uuid(),

    userId: z.uuid(),

    role: assignableAdministratorRoleSchema,

    stateId: z.uuid().nullable(),

    expectedVersion: z.number()
      .int()
      .positive(),

    reason: administratorReasonSchema,
  })
  .strict()
  .refine(
    (value) =>
      validRoleState(
        value.role,
        value.stateId
      ),
    {
      path: ["stateId"],

      message:
        "Invalid state assignment for the selected role.",
    }
  );

export const administratorAssignmentSchema =
  z.object({
    userId: z.uuid(),

    fullName: z.string().min(1),

    role: assignableAdministratorRoleSchema,

    stateId: z.uuid().nullable(),

    stateName: z.string().nullable(),

    assignmentVersion: z.number()
      .int()
      .positive(),

    profileActive: z.boolean(),

    membershipActive: z.boolean(),

    hasPendingInvitation: z.boolean(),
  })
  .strict()
  .refine(
    (value) =>
      validRoleState(
        value.role,
        value.stateId
      ),
    {
      message: "Invalid administrator assignment.",
    }
  );

export const administratorAssignmentResultSchema =
  z.object({
    historyId: z.uuid(),

    userId: z.uuid(),

    role: assignableAdministratorRoleSchema,

    stateId: z.uuid().nullable(),

    assignmentVersion: z.number()
      .int()
      .min(2),

    reused: z.boolean(),
  })
  .strict()
  .refine(
    (value) =>
      validRoleState(
        value.role,
        value.stateId
      ),
    {
      message: "Invalid assignment result.",
    }
  );

export const administratorAssignmentHistoryRecordSchema =
  z.object({
    id: z.uuid(),

    userId: z.uuid(),

    previousRole:
      assignableAdministratorRoleSchema,

    previousStateId:
      z.uuid().nullable(),

    previousStateName:
      z.string().nullable(),

    newRole:
      assignableAdministratorRoleSchema,

    newStateId:
      z.uuid().nullable(),

    newStateName:
      z.string().nullable(),

    previousVersion:
      z.number().int().positive(),

    newVersion:
      z.number().int().min(2),

    reason:
      administratorReasonSchema,

    changedBy:
      z.uuid(),

    changedByName:
      z.string().min(1),

    createdAt:
      z.iso.datetime({
        offset: true,
      }),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.newVersion !==
        value.previousVersion + 1
    ) {
      context.addIssue({
        code: "custom",

        path: ["newVersion"],

        message:
          "Invalid assignment version sequence.",
      });
    }

    if (
      !validRoleState(
        value.previousRole,
        value.previousStateId
      ) ||

      !validRoleState(
        value.newRole,
        value.newStateId
      )
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Invalid historical role assignment.",
      });
    }

    if (
      value.previousRole === value.newRole &&

      value.previousStateId === value.newStateId
    ) {
      context.addIssue({
        code: "custom",

        message:
          "History must represent an assignment change.",
      });
    }

    if (
      value.userId === value.changedBy
    ) {
      context.addIssue({
        code: "custom",

        message:
          "Self-management is prohibited.",
      });
    }
  });

export const administratorAssignmentHistorySchema =
  z.array(
    administratorAssignmentHistoryRecordSchema
  )
  .max(
    ADMINISTRATOR_ASSIGNMENT_LIMITS
      .MAX_HISTORY_RECORDS
  );