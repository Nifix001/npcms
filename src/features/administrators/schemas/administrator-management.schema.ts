import { z } from "zod";

import {
  ADMINISTRATOR_ROLES,
  ASSIGNABLE_ADMINISTRATOR_ROLES,
  ADMINISTRATOR_MANAGEMENT_LIMITS,
  ADMINISTRATOR_MANAGEMENT_MESSAGES,
} from "../constants/administrator-management.constants";

export const administratorRoleSchema =
  z.enum(ADMINISTRATOR_ROLES);

export const assignableAdministratorRoleSchema =
  z.enum(ASSIGNABLE_ADMINISTRATOR_ROLES);

export const administratorUserIdSchema =
  z.object({
    userId: z.uuid(),
  }).strict();

export const administratorFullNameSchema =
  z.string()
    .trim()
    .min(
      ADMINISTRATOR_MANAGEMENT_LIMITS
        .MIN_FULL_NAME_LENGTH
    )
    .max(
      ADMINISTRATOR_MANAGEMENT_LIMITS
        .MAX_FULL_NAME_LENGTH
    );

export const administratorEmailSchema =
  z.email()
    .trim()
    .max(
      ADMINISTRATOR_MANAGEMENT_LIMITS
        .MAX_EMAIL_LENGTH
    )
    .transform((email) =>
      email.toLowerCase()
    );

export const administratorReasonSchema =
  z.string()
    .trim()
    .min(1)
    .max(
      ADMINISTRATOR_MANAGEMENT_LIMITS
        .MAX_REASON_LENGTH
    );

export const administratorRoleAssignmentSchema =
  z.discriminatedUnion("role", [
    z.object({
      role: z.literal("STATE_ADMIN"),

      stateId: z.uuid(),
    }).strict(),

    z.object({
      role: z.literal("NATIONAL_ADMIN"),

      stateId: z.null(),
    }).strict(),
  ]);

export const administratorManagementAccessSchema =
  z.object({
    actorId: z.uuid(),

    role: administratorRoleSchema,

    stateId: z.uuid().nullable(),

    canViewAdministrators:
      z.boolean(),

    canViewNationally:
      z.boolean(),

    canManageStateAdministrators:
      z.boolean(),

    canManageNationalAdministrators:
      z.boolean(),

    canManageSuperAdministrators:
      z.literal(false),

    canManageOwnMembership:
      z.literal(false),
  }).strict().superRefine(
    (value, context) => {
      const isNational =
        value.role === "SUPER_ADMIN" ||
        value.role === "NATIONAL_ADMIN";

      const isSuper =
        value.role === "SUPER_ADMIN";

      const validState =
        value.role === "STATE_ADMIN"
          ? value.stateId !== null
          : value.stateId === null;

      if (!validState) {
        context.addIssue({
          code: "custom",

          path: ["stateId"],

          message:
            "Invalid administrator jurisdiction.",
        });
      }

      if (
        !value.canViewAdministrators ||

        value.canViewNationally !==
          isNational ||

        value.canManageStateAdministrators !==
          isNational ||

        value.canManageNationalAdministrators !==
          isSuper
      ) {
        context.addIssue({
          code: "custom",

          message:
            ADMINISTRATOR_MANAGEMENT_MESSAGES
              .ACCESS_DENIED,
        });
      }
    }
  );

export const administratorTargetAccessSchema =
  z.object({
    targetUserId: z.uuid(),

    canView: z.literal(true),

    canManage: z.boolean(),
  }).strict();