import {
  z,
} from "zod";

import {
  administratorRoleSchema,
} from "./administrator-management.schema";

import {
  ADMINISTRATOR_DIRECTORY_ROLES,
  ADMINISTRATOR_DIRECTORY_STATUSES,
  ADMINISTRATOR_DIRECTORY_LIMITS,
} from "../constants/administrator-directory.constants";


export const administratorDirectoryPageSizeSchema =
  z.union([
    z.literal(10),
    z.literal(20),
    z.literal(50),
    z.literal(100),
  ]);


export const administratorDirectoryStateFilterSchema =
  z.union([
    z.literal("ALL"),

    z.literal("NATIONAL"),

    z.uuid(),
  ]);


export const administratorDirectoryFiltersSchema =
  z.object({

    search: z.string()
      .trim()
      .max(
        ADMINISTRATOR_DIRECTORY_LIMITS
          .MAX_SEARCH_LENGTH
      ),

    role: z.enum(
      ADMINISTRATOR_DIRECTORY_ROLES
    ),

    state:
      administratorDirectoryStateFilterSchema,

    status: z.enum(
      ADMINISTRATOR_DIRECTORY_STATUSES
    ),

    page: z.number()
      .int()
      .min(1)
      .max(
        ADMINISTRATOR_DIRECTORY_LIMITS
          .MAX_PAGE
      ),

    pageSize:
      administratorDirectoryPageSizeSchema,

  })
  .strict();


export const administratorDirectoryInvitationStatusSchema =
  z.enum([
    "PENDING",
    "SENT",
    "ACCEPTED",
    "FAILED",
    "EXPIRED",
    "CANCELLED",
  ]);


export const administratorDirectoryItemSchema =
  z.object({

    userId:
      z.uuid(),

    fullName:
      z.string().min(1),

    email:
      z.union([
        z.email(),
        z.literal(""),
      ]),

    role:
      administratorRoleSchema,

    stateId:
      z.uuid().nullable(),

    stateName:
      z.string().nullable(),

    profileActive:
      z.boolean(),

    membershipActive:
      z.boolean(),

    assignmentVersion:
      z.number().int().positive(),

    status:
      z.enum([
        "ACTIVE",
        "INACTIVE",
        "INVITED",
      ]),

    invitationStatus:
      administratorDirectoryInvitationStatusSchema
        .nullable(),

    invitationExpiresAt:
      z.iso.datetime({
        offset: true,
      }).nullable(),

    hasUnresolvedInvitation:
      z.boolean(),

    canManage:
      z.boolean(),

    createdAt:
      z.iso.datetime({
        offset: true,
      }),

    updatedAt:
      z.iso.datetime({
        offset: true,
      }),

  })
  .strict()
  .superRefine((value, context) => {

    const validScope =
      value.role === "STATE_ADMIN"
        ? value.stateId !== null
        : value.stateId === null;

    if (!validScope) {
      context.addIssue({
        code: "custom",

        path: ["stateId"],

        message:
          "Invalid administrator jurisdiction.",
      });
    }

    const accountActive =
      value.profileActive &&
      value.membershipActive;

    if (
      (value.status === "ACTIVE") !==
      accountActive
    ) {
      context.addIssue({
        code: "custom",

        path: ["status"],

        message:
          "Inconsistent administrator status.",
      });
    }

    if (
      value.role === "SUPER_ADMIN" &&
      value.canManage
    ) {
      context.addIssue({
        code: "custom",

        path: ["canManage"],

        message:
          "Super administrators cannot be managed.",
      });
    }

    if (
      value.status === "INVITED" &&

      value.invitationStatus !== "PENDING" &&

      value.invitationStatus !== "SENT"
    ) {
      context.addIssue({
        code: "custom",

        path: ["invitationStatus"],

        message:
          "Invalid pending invitation status.",
      });
    }

  });


const countSchema =
  z.number()
    .int()
    .nonnegative();


export const administratorDirectorySummarySchema =
  z.object({

    total: countSchema,

    active: countSchema,

    inactive: countSchema,

    invited: countSchema,

    superAdmins: countSchema,

    nationalAdmins: countSchema,

    stateAdmins: countSchema,

  })
  .strict()
  .refine(
    (value) =>

      value.total ===

        value.active +
        value.inactive +
        value.invited

      &&

      value.total ===

        value.superAdmins +
        value.nationalAdmins +
        value.stateAdmins,

    {
      message:
        "Inconsistent administrator statistics.",
    }
  );


export const administratorDirectoryPaginationSchema =
  z.object({

    page:
      z.number().int().positive(),

    pageSize:
      administratorDirectoryPageSizeSchema,

    total:
      countSchema,

    totalPages:
      z.number().int().positive(),

  })
  .strict()
  .refine(
    (value) =>

      value.page <= value.totalPages

      &&

      value.totalPages ===
        Math.max(
          1,

          Math.ceil(
            value.total /
            value.pageSize
          )
        ),

    {
      message:
        "Invalid directory pagination.",
    }
  );


export const administratorDirectoryStateSchema =
  z.object({

    id:
      z.uuid(),

    name:
      z.string().min(1),

    isActive:
      z.boolean(),

  })
  .strict();


export const administratorDirectoryResponseSchema =
  z.object({

    administrators:
      z.array(
        administratorDirectoryItemSchema
      ).max(100),

    summary:
      administratorDirectorySummarySchema,

    pagination:
      administratorDirectoryPaginationSchema,

    states:
      z.array(
        administratorDirectoryStateSchema
      ),

  })
  .strict()
  .superRefine((value, context) => {

    const uniqueIds =
      new Set(
        value.administrators.map(
          (administrator) =>
            administrator.userId
        )
      );

    if (
      uniqueIds.size !==
        value.administrators.length
    ) {
      context.addIssue({
        code: "custom",

        path: ["administrators"],

        message:
          "Duplicate administrator records.",
      });
    }

    if (
      value.pagination.total >
        value.summary.total
    ) {
      context.addIssue({
        code: "custom",

        path: ["pagination"],

        message:
          "Filtered total exceeds directory total.",
      });
    }

    const expectedRecords =
      Math.min(

        value.pagination.pageSize,

        Math.max(

          0,

          value.pagination.total -

            (
              value.pagination.page - 1
            ) *

            value.pagination.pageSize
        )
      );

    if (
      value.administrators.length !==
        expectedRecords
    ) {
      context.addIssue({
        code: "custom",

        path: ["administrators"],

        message:
          "Inconsistent directory page size.",
      });
    }

  });