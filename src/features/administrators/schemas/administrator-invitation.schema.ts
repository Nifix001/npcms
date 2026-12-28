import { z } from "zod";

import {
  administratorFullNameSchema,
  administratorEmailSchema,
  assignableAdministratorRoleSchema,
} from "./administrator-management.schema";

import {
  ADMINISTRATOR_INVITATION_STATUSES,
} from "../constants/administrator-invitation.constants";

export const administratorInvitationSchema =
  z.object({
    requestId: z.uuid(),

    fullName:
      administratorFullNameSchema,

    email:
      administratorEmailSchema,

    role:
      assignableAdministratorRoleSchema,

    stateId:
      z.uuid().nullable(),
  })
  .strict()
  .superRefine((value, context) => {
    if (
      value.role === "STATE_ADMIN" &&
      !value.stateId
    ) {
      context.addIssue({
        code: "custom",

        path: ["stateId"],

        message:
          "Select a state for the administrator.",
      });
    }

    if (
      value.role === "NATIONAL_ADMIN" &&
      value.stateId !== null
    ) {
      context.addIssue({
        code: "custom",

        path: ["stateId"],

        message:
          "National administrators cannot have state assignments.",
      });
    }
  });

export const administratorInvitationReservationSchema =
  z.object({
    invitationId: z.uuid(),

    status: z.enum(
      ADMINISTRATOR_INVITATION_STATUSES
    ),

    reused: z.boolean(),
  }).strict();

export const administratorInvitationResultSchema =
  z.object({
    invitationId: z.uuid(),

    userId: z.uuid(),

    status: z.literal("SENT"),
  }).strict();

export type AdministratorInvitationInput =
  z.infer<
    typeof administratorInvitationSchema
  >;