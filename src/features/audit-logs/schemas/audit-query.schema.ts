import { z } from "zod";

import {
  AUDIT_MODULES,
  AUDIT_OUTCOMES,
  AUDIT_SEVERITIES,
} from "../constants/audit.constants";

import {
  AUDIT_QUERY_LIMITS,
  AUDIT_QUERY_OUTCOMES,
  AUDIT_QUERY_SOURCES,
} from "../constants/audit-query.constants";

const optionalText = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      const trimmed = value.trim();

      return trimmed === ""
        ? undefined
        : trimmed;
    }

    return value;
  },
  z.string()
    .max(AUDIT_QUERY_LIMITS.MAX_SEARCH_LENGTH)
    .optional()
);

const optionalUuid = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.uuid().optional()
);

const optionalDate = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.iso.date().optional()
);

export const auditQuerySchema = z.object({

  search: optionalText,

  module: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(AUDIT_MODULES).optional()
  ),

  outcome: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(AUDIT_QUERY_OUTCOMES).optional()
  ),

  severity: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(AUDIT_SEVERITIES).optional()
  ),

  stateId: optionalUuid,

  actorId: optionalUuid,

  from: optionalDate,

  to: optionalDate,

  page: z.coerce.number()
    .int()
    .min(1)
    .max(AUDIT_QUERY_LIMITS.MAX_PAGE)
    .default(AUDIT_QUERY_LIMITS.DEFAULT_PAGE),

  pageSize: z.coerce.number()
    .int()
    .min(1)
    .max(AUDIT_QUERY_LIMITS.MAX_PAGE_SIZE)
    .default(AUDIT_QUERY_LIMITS.DEFAULT_PAGE_SIZE),

}).superRefine((value, context) => {

  if (
    value.from &&
    value.to &&
    value.from > value.to
  ) {

    context.addIssue({
      code: "custom",
      path: ["to"],
      message:
        "The end date cannot precede the start date.",
    });

  }

});

export const auditListRecordSchema = z.object({

  id: z.uuid(),

  eventId: z.uuid(),

  module: z.enum(AUDIT_MODULES),

  action: z.string().min(1).max(80),

  outcome: z.enum(AUDIT_OUTCOMES).nullable(),

  severity: z.enum(AUDIT_SEVERITIES),

  actorUserId: z.uuid().nullable(),

  actorRole: z.enum([
    "SUPER_ADMIN",
    "NATIONAL_ADMIN",
    "STATE_ADMIN",
  ]).nullable(),

  stateId: z.uuid().nullable(),

  stateName: z.string().nullable(),

  resourceType: z.string().min(1).max(64),

  resourceId: z.uuid().nullable(),

  occurredAt: z.iso.datetime({
    offset: true,
  }),

  source: z.enum(AUDIT_QUERY_SOURCES),

});

export const auditQuerySummarySchema = z.object({

  total: z.number().int().nonnegative(),

  successful: z.number().int().nonnegative(),

  failed: z.number().int().nonnegative(),

  denied: z.number().int().nonnegative(),

  unspecified: z.number().int().nonnegative(),

  critical: z.number().int().nonnegative(),

});

export const auditPaginationSchema = z.object({

  page: z.number().int().positive(),

  pageSize: z.number().int().positive().max(100),

  total: z.number().int().nonnegative(),

  totalPages: z.number().int().positive(),

});

export const auditStateOptionSchema = z.object({

  id: z.uuid(),

  name: z.string().min(1),

});

export const auditQueryResponseSchema = z.object({

  records: z.array(auditListRecordSchema),

  summary: auditQuerySummarySchema,

  pagination: auditPaginationSchema,

  states: z.array(auditStateOptionSchema),

});